import { createHash, randomBytes } from "node:crypto";
import { FieldValue, type Timestamp } from "firebase-admin/firestore";
import { getDb } from "@/lib/firebase-admin";
import { normalizeEmail } from "@/lib/admin-auth";

export const DEVICE_COOKIE = "lcdai_admin_device";
export const DEVICE_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 hours

export type TrustedDeviceStatus = "active" | "revoked";

export interface TrustedDeviceRecord {
  id: string;
  adminUid: string;
  adminEmail: string;
  status: TrustedDeviceStatus;
  createdAt: string | null;
  expiresAt: string | null;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

function hashCredential(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

function toIso(value: unknown): string | null {
  if (!value) return null;
  if (typeof (value as Timestamp).toDate === "function") {
    return (value as Timestamp).toDate().toISOString();
  }
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return null;
}

/** Cryptographically random device credential (returned only to set as HttpOnly cookie). */
export function generateDeviceCredential(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * Register a trusted device after successful email verification.
 * Stores only the hash in Firestore. Returns the raw credential for the cookie.
 */
export async function registerTrustedDevice(input: {
  adminUid: string;
  adminEmail: string;
  deviceLabel?: string;
}): Promise<{ credential: string; expiresAt: Date }> {
  const credential = generateDeviceCredential();
  const tokenHash = hashCredential(credential);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + DEVICE_MAX_AGE_SECONDS * 1000);

  await getDb()
    .collection("admin_trusted_devices")
    .doc(tokenHash)
    .set({
      adminUid: input.adminUid,
      adminEmail: normalizeEmail(input.adminEmail),
      tokenHash,
      deviceLabel: input.deviceLabel ?? null,
      status: "active",
      createdAt: FieldValue.serverTimestamp(),
      expiresAt,
      lastUsedAt: FieldValue.serverTimestamp(),
      revokedAt: null,
    });

  return { credential, expiresAt };
}

/**
 * Validate a raw device credential from the cookie.
 * Returns the record if active, not expired, and matches the email (when provided).
 */
export async function validateTrustedDevice(
  credential: string,
  expectedEmail?: string
): Promise<TrustedDeviceRecord | null> {
  if (!credential || credential.length < 16) return null;

  const tokenHash = hashCredential(credential);
  const snap = await getDb()
    .collection("admin_trusted_devices")
    .doc(tokenHash)
    .get();

  if (!snap.exists) return null;
  const data = snap.data()!;

  if (data.status !== "active") return null;

  const expiresAt = toIso(data.expiresAt);
  if (!expiresAt || Date.now() > new Date(expiresAt).getTime()) {
    return null;
  }

  const adminEmail = normalizeEmail(String(data.adminEmail ?? ""));
  if (expectedEmail && adminEmail !== normalizeEmail(expectedEmail)) {
    return null;
  }

  return {
    id: snap.id,
    adminUid: String(data.adminUid ?? ""),
    adminEmail,
    status: "active",
    createdAt: toIso(data.createdAt),
    expiresAt,
    lastUsedAt: toIso(data.lastUsedAt),
    revokedAt: toIso(data.revokedAt),
  };
}

/** Touch lastUsedAt after a successful trusted-device login. */
export async function touchTrustedDevice(tokenHash: string): Promise<void> {
  await getDb()
    .collection("admin_trusted_devices")
    .doc(tokenHash)
    .update({ lastUsedAt: FieldValue.serverTimestamp() });
}

export async function revokeTrustedDevice(tokenHash: string): Promise<void> {
  await getDb()
    .collection("admin_trusted_devices")
    .doc(tokenHash)
    .set(
      {
        status: "revoked",
        revokedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
}

export function deviceCookieOptions(maxAge: number) {
  const isProduction = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
