import { FieldValue } from "firebase-admin/firestore";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  normalizeEmail,
  resolveAdminByEmail,
} from "@/lib/admin-auth";
import { writeAudit } from "@/lib/audit";
import { getAdminAuth, getDb } from "@/lib/firebase-admin";
import { allowAction, clientIp } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const isProduction = process.env.NODE_ENV === "production";

/* The same message for every failure, so it never reveals who is approved. */
const GENERIC_FAILURE = "Sign-in failed. Please request a new link and try again.";

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

async function tryAudit(entry: Parameters<typeof writeAudit>[0]) {
  try {
    await writeAudit(entry);
  } catch (error) {
    console.error(
      "Audit write failed:",
      error instanceof Error ? error.message : "unknown error"
    );
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail("Invalid request.", 403);

  let idToken: unknown;
  try {
    idToken = ((await request.json()) as { idToken?: unknown }).idToken;
  } catch {
    return fail("Invalid request.", 400);
  }
  if (typeof idToken !== "string" || idToken.length < 20) {
    return fail("Invalid request.", 400);
  }

  try {
    if (!(await allowAction("session-ip", clientIp(request), 20, 900))) {
      return fail("Too many attempts. Please wait a few minutes.", 429);
    }

    const auth = getAdminAuth();
    const decoded = await auth.verifyIdToken(idToken);
    const email = decoded.email ? normalizeEmail(decoded.email) : null;

    /* Only the emailed sign-in link is accepted (it signs in as "password"). */
    const usedEmailLink = decoded.firebase?.sign_in_provider === "password";
    const verified = decoded.email_verified === true && usedEmailLink;
    const record = email && verified ? await resolveAdminByEmail(email) : null;

    if (!email || !record) {
      if (email) {
        await tryAudit({
          adminEmail: email,
          adminUid: decoded.uid,
          action: "admin.access_denied",
          targetType: "admin",
          targetId: email,
          summary: "Sign-in refused",
        });
      }
      return fail(GENERIC_FAILURE, 401);
    }

    /* Firebase only allows a session cookie shortly after a fresh sign-in. */
    const sessionCookie = await auth.createSessionCookie(idToken, {
      expiresIn: SESSION_MAX_AGE_SECONDS * 1000,
    });

    if (!record.isOwner) {
      await getDb()
        .collection("admins")
        .doc(email)
        .set(
          {
            uid: decoded.uid,
            status: "active",
            lastSignInAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
    }

    await tryAudit({
      adminEmail: email,
      adminUid: decoded.uid,
      action: "admin.sign_in",
      targetType: "admin",
      targetId: email,
      summary: "Signed in",
    });

    const response = NextResponse.json({ ok: true });
    response.cookies.set({
      name: SESSION_COOKIE,
      value: sessionCookie,
      ...cookieOptions(SESSION_MAX_AGE_SECONDS),
    });
    return response;
  } catch (error) {
    console.error(
      "Admin sign-in failed:",
      error instanceof Error ? error.message : "unknown error"
    );
    return fail(GENERIC_FAILURE, 401);
  }
}

/* Sign out: ends the session for real, not just the cookie in this browser. */
export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return fail("Invalid request.", 403);

  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      const auth = getAdminAuth();
      const decoded = await auth.verifySessionCookie(token, false);
      await auth.revokeRefreshTokens(decoded.sub);
      if (decoded.email) {
        await tryAudit({
          adminEmail: normalizeEmail(decoded.email),
          adminUid: decoded.uid,
          action: "admin.sign_out",
          targetType: "admin",
          targetId: normalizeEmail(decoded.email),
          summary: "Signed out",
        });
      }
    } catch {
      // The cookie is cleared below even if the session was already invalid.
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({ name: SESSION_COOKIE, value: "", ...cookieOptions(0) });
  return response;
}
