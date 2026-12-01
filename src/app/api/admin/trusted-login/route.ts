import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveAdminByEmail, normalizeEmail } from "@/lib/admin-auth";
import { getAdminAuth } from "@/lib/firebase-admin";
import { allowAction, clientIp } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request-guard";
import {
  DEVICE_COOKIE,
  touchTrustedDevice,
  validateTrustedDevice,
} from "@/lib/trusted-device";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
});

/**
 * Attempt sign-in using an existing trusted-device cookie.
 * Returns a Firebase custom token when the device is still approved.
 * Returns { needsEmail: true } when email-link verification is required.
 * Never reveals whether the email is an approved admin.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 403 });
  }

  if (!(await allowAction("trusted-login-ip", clientIp(request), 20, 900))) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Enter a valid email address." },
      { status: 422 }
    );
  }
  const email = normalizeEmail(parsed.data.email);

  const cookieHeader = request.headers.get("cookie") ?? "";
  const match = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${DEVICE_COOKIE}=`));
  const credential = match
    ? decodeURIComponent(match.slice(DEVICE_COOKIE.length + 1))
    : "";

  if (!credential) {
    return NextResponse.json({ ok: true, needsEmail: true });
  }

  const device = await validateTrustedDevice(credential, email);
  if (!device || !device.adminUid) {
    return NextResponse.json({ ok: true, needsEmail: true });
  }

  /* Admin must still be invited/active (or owner). Suspension/revocation blocks access. */
  const record = await resolveAdminByEmail(email);
  if (!record) {
    return NextResponse.json({ ok: true, needsEmail: true });
  }

  try {
    const customToken = await getAdminAuth().createCustomToken(device.adminUid, {
      email,
      trustedDevice: true,
    });

    await touchTrustedDevice(device.id);

    return NextResponse.json({
      ok: true,
      needsEmail: false,
      customToken,
    });
  } catch (err) {
    console.error(
      "Trusted-device custom token failed:",
      err instanceof Error ? err.message : "unknown"
    );
    return NextResponse.json({ ok: true, needsEmail: true });
  }
}
