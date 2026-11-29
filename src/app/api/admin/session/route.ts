import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  normalizeEmail,
  resolveAdminByEmail,
} from "@/lib/admin-auth";
import { writeAudit } from "@/lib/audit";
import { getAdminAuth, getDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const isProduction = process.env.NODE_ENV === "production";

export async function POST(request: Request) {
  let idToken: unknown;
  try {
    const body = (await request.json()) as { idToken?: unknown };
    idToken = body.idToken;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request." },
      { status: 400 }
    );
  }

  if (typeof idToken !== "string" || idToken.length < 20) {
    return NextResponse.json(
      { ok: false, error: "Invalid request." },
      { status: 400 }
    );
  }

  try {
    const auth = getAdminAuth();
    const decoded = await auth.verifyIdToken(idToken);
    const email = decoded.email ? normalizeEmail(decoded.email) : null;

    if (!email || decoded.email_verified !== true) {
      return NextResponse.json(
        { ok: false, error: "Your Google account email is not verified." },
        { status: 403 }
      );
    }

    const record = await resolveAdminByEmail(email);
    if (!record) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "This Google account is not approved for the admin area. Please ask the owner to add your email.",
        },
        { status: 403 }
      );
    }

    const sessionCookie = await auth.createSessionCookie(idToken, {
      expiresIn: SESSION_MAX_AGE_SECONDS * 1000,
    });

    if (!record.isOwner) {
      await getDb()
        .collection("admins")
        .doc(email)
        .set({ lastSignInAt: FieldValue.serverTimestamp() }, { merge: true });
    }

    await writeAudit({
      adminEmail: email,
      action: "admin.sign_in",
      targetType: "admin",
      targetId: email,
      summary: "Signed in",
    });

    const response = NextResponse.json({ ok: true });
    response.cookies.set({
      name: SESSION_COOKIE,
      value: sessionCookie,
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    return response;
  } catch (error) {
    console.error(
      "Admin sign-in failed:",
      error instanceof Error ? error.message : "unknown error"
    );
    return NextResponse.json(
      { ok: false, error: "Sign-in failed. Please try again." },
      { status: 401 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
