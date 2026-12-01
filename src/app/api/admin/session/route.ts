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
import {
  DEVICE_COOKIE,
  DEVICE_MAX_AGE_SECONDS,
  deviceCookieOptions,
  registerTrustedDevice,
} from "@/lib/trusted-device";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const isProduction = process.env.NODE_ENV === "production";

const GENERIC_FAILURE =
  "Sign-in failed. Please request a new link and try again.";

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

function sessionCookieOptions(maxAge: number) {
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

  let body: { idToken?: unknown; viaTrustedDevice?: unknown };
  try {
    body = (await request.json()) as {
      idToken?: unknown;
      viaTrustedDevice?: unknown;
    };
  } catch {
    return fail("Invalid request.", 400);
  }

  const idToken = body.idToken;
  const viaTrustedDevice = body.viaTrustedDevice === true;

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
    const provider = decoded.firebase?.sign_in_provider;

    /*
      Accept:
      - Email link sign-in (provider "password") with verified email
      - Trusted-device custom token (provider "custom") when viaTrustedDevice is set
    */
    const usedEmailLink = provider === "password" && decoded.email_verified === true;
    const usedTrusted =
      viaTrustedDevice && provider === "custom" && Boolean(email);

    if (!usedEmailLink && !usedTrusted) {
      return fail(GENERIC_FAILURE, 401);
    }

    const record = email ? await resolveAdminByEmail(email) : null;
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
      action: viaTrustedDevice ? "admin.sign_in_trusted" : "admin.sign_in",
      targetType: "admin",
      targetId: email,
      summary: viaTrustedDevice
        ? "Signed in via trusted device"
        : "Signed in",
    });

    const response = NextResponse.json({ ok: true });
    response.cookies.set({
      name: SESSION_COOKIE,
      value: sessionCookie,
      ...sessionCookieOptions(SESSION_MAX_AGE_SECONDS),
    });

    /*
      After a fresh email-link verification, register this browser as a
      trusted device for 12 hours. Trusted-device re-logins keep the existing
      device cookie (do not mint a new one every time).
    */
    if (usedEmailLink) {
      try {
        const { credential } = await registerTrustedDevice({
          adminUid: decoded.uid,
          adminEmail: email,
        });
        response.cookies.set({
          name: DEVICE_COOKIE,
          value: credential,
          ...deviceCookieOptions(DEVICE_MAX_AGE_SECONDS),
        });
      } catch (err) {
        console.error(
          "Trusted device registration failed:",
          err instanceof Error ? err.message : "unknown"
        );
        // Session still succeeds; device trust is best-effort.
      }
    }

    return response;
  } catch (error) {
    console.error(
      "Admin sign-in failed:",
      error instanceof Error ? error.message : "unknown error"
    );
    return fail(GENERIC_FAILURE, 401);
  }
}

/*
  Sign out: clear the active session cookie only.
  Do NOT revoke Firebase refresh tokens (would disrupt other sessions).
  Do NOT clear or revoke the trusted-device cookie / record.
*/
export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return fail("Invalid request.", 403);

  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      const auth = getAdminAuth();
      const decoded = await auth.verifySessionCookie(token, false);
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
      // Cookie is cleared below even if the session was already invalid.
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    ...sessionCookieOptions(0),
  });
  return response;
}
