import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminAuth, getDb } from "@/lib/firebase-admin";

export const SESSION_COOKIE = "lcdai_admin_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;

export type AdminStatus = "invited" | "active" | "suspended" | "revoked";

export interface AdminUser {
  uid: string;
  email: string;
  name: string | null;
  isOwner: boolean;
}

export interface AdminRow {
  email: string;
  uid: string | null;
  status: AdminStatus;
  isOwner: boolean;
  addedBy: string | null;
  addedAt: string | null;
  lastSignInAt: string | null;
  statusChangedBy: string | null;
  statusChangedAt: string | null;
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function ownerEmail(): string | null {
  const raw = process.env.ADMIN_OWNER_EMAIL;
  return raw ? normalizeEmail(raw) : null;
}

export function toStatus(value: unknown): AdminStatus {
  return value === "invited" || value === "active" || value === "suspended"
    ? value
    : "revoked";
}

/* Only "invited" and "active" admins may sign in. The owner always may. */
export async function resolveAdminByEmail(
  email: string
): Promise<{ isOwner: boolean } | null> {
  const normalized = normalizeEmail(email);
  const owner = ownerEmail();
  if (owner && normalized === owner) return { isOwner: true };

  const snap = await getDb().collection("admins").doc(normalized).get();
  const status = snap.exists ? toStatus(snap.data()?.status) : null;
  if (status === "invited" || status === "active") return { isOwner: false };
  return null;
}

/*
  Checked again on every request, so a suspended or revoked admin loses
  access at once. The session is also checked against Firebase for
  revoked sign-ins (this is what makes sign-out really end the session).
*/
export const getCurrentAdmin = cache(async (): Promise<AdminUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const decoded = await getAdminAuth().verifySessionCookie(token, true);
    const email = decoded.email ? normalizeEmail(decoded.email) : null;
    if (!email || decoded.email_verified !== true) return null;

    const record = await resolveAdminByEmail(email);
    if (!record) return null;

    return {
      uid: decoded.uid,
      email,
      name: typeof decoded.name === "string" ? decoded.name : null,
      isOwner: record.isOwner,
    };
  } catch {
    return null;
  }
});

export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

function toIso(value: unknown): string | null {
  if (value && typeof (value as { toDate?: unknown }).toDate === "function") {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

function str(value: unknown): string | null {
  return value ? String(value) : null;
}

export async function listAdmins(): Promise<AdminRow[]> {
  const owner = ownerEmail();
  const snap = await getDb().collection("admins").get();

  const rows = snap.docs
    .filter((d) => d.id !== owner)
    .map((d): AdminRow => {
      const data = d.data();
      const status = toStatus(data.status);
      const byRevoke = status === "revoked";
      return {
        email: String(data.email ?? d.id),
        uid: str(data.uid),
        status,
        isOwner: false,
        addedBy: str(data.addedBy),
        addedAt: toIso(data.addedAt),
        lastSignInAt: toIso(data.lastSignInAt),
        statusChangedBy:
          status === "suspended" || byRevoke
            ? str(byRevoke ? data.revokedBy : data.suspendedBy)
            : null,
        statusChangedAt:
          status === "suspended" || byRevoke
            ? toIso(byRevoke ? data.revokedAt : data.suspendedAt)
            : null,
      };
    })
    .sort((a, b) => a.email.localeCompare(b.email));

  if (!owner) return rows;
  const ownerRow: AdminRow = {
    email: owner,
    uid: null,
    status: "active",
    isOwner: true,
    addedBy: null,
    addedAt: null,
    lastSignInAt: null,
    statusChangedBy: null,
    statusChangedAt: null,
  };
  return [ownerRow, ...rows];
}
