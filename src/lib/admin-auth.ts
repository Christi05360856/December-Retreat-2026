import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminAuth, getDb } from "@/lib/firebase-admin";

export const SESSION_COOKIE = "lcdai_admin_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24;

export interface AdminUser {
  email: string;
  name: string | null;
  isOwner: boolean;
}

export interface AdminRow {
  email: string;
  status: "active" | "revoked";
  isOwner: boolean;
  addedBy: string | null;
  addedAt: string | null;
  lastSignInAt: string | null;
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function ownerEmail(): string | null {
  const raw = process.env.ADMIN_OWNER_EMAIL;
  return raw ? normalizeEmail(raw) : null;
}

/* Is this email allowed in the admin area right now? */
export async function resolveAdminByEmail(
  email: string
): Promise<{ isOwner: boolean } | null> {
  const normalized = normalizeEmail(email);
  const owner = ownerEmail();
  if (owner && normalized === owner) return { isOwner: true };

  const snap = await getDb().collection("admins").doc(normalized).get();
  if (snap.exists && snap.data()?.status === "active") {
    return { isOwner: false };
  }
  return null;
}

/* Checked again on every request, so a revoked admin loses access at once. */
export const getCurrentAdmin = cache(async (): Promise<AdminUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const decoded = await getAdminAuth().verifySessionCookie(token, false);
    const email = decoded.email ? normalizeEmail(decoded.email) : null;
    if (!email || decoded.email_verified !== true) return null;

    const record = await resolveAdminByEmail(email);
    if (!record) return null;

    return {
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

export async function listAdmins(): Promise<AdminRow[]> {
  const owner = ownerEmail();
  const snap = await getDb().collection("admins").get();

  const rows = snap.docs
    .filter((d) => d.id !== owner)
    .map((d): AdminRow => {
      const data = d.data();
      return {
        email: String(data.email ?? d.id),
        status: data.status === "revoked" ? "revoked" : "active",
        isOwner: false,
        addedBy: data.addedBy ? String(data.addedBy) : null,
        addedAt: toIso(data.addedAt),
        lastSignInAt: toIso(data.lastSignInAt),
      };
    })
    .sort((a, b) => a.email.localeCompare(b.email));

  if (!owner) return rows;
  const ownerRow: AdminRow = {
    email: owner,
    status: "active",
    isOwner: true,
    addedBy: null,
    addedAt: null,
    lastSignInAt: null,
  };
  return [ownerRow, ...rows];
}
