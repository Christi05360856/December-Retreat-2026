import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAdmin, ownerEmail } from "@/lib/admin-auth";
import { writeAudit } from "@/lib/audit";
import { getDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  .max(120, "Email is too long");

const addSchema = z.object({ email: emailField });
const changeSchema = z.object({
  email: emailField,
  status: z.enum(["active", "revoked"]),
});

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

async function requireOwner() {
  const admin = await getCurrentAdmin();
  if (!admin) return { admin: null, error: fail("Please sign in again.", 401) };
  if (!admin.isOwner) {
    return { admin: null, error: fail("Only the owner can do this.", 403) };
  }
  return { admin, error: null };
}

export async function POST(request: Request) {
  const { admin, error } = await requireOwner();
  if (!admin) return error;

  const parsed = addSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid email.", 422);
  }

  const email = parsed.data.email;
  if (email === ownerEmail()) {
    return fail("That is the owner account. It already has access.", 400);
  }

  const ref = getDb().collection("admins").doc(email);
  const snap = await ref.get();
  if (snap.exists && snap.data()?.status === "active") {
    return fail("This email is already approved.", 409);
  }

  await ref.set(
    {
      email,
      status: "active",
      addedBy: admin.email,
      addedAt: FieldValue.serverTimestamp(),
      revokedBy: null,
      revokedAt: null,
    },
    { merge: true }
  );

  await writeAudit({
    adminEmail: admin.email,
    action: "admin.add",
    targetType: "admin",
    targetId: email,
    summary: `Approved ${email} as an admin`,
  });

  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request) {
  const { admin, error } = await requireOwner();
  if (!admin) return error;

  const parsed = changeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid request.", 422);
  }

  const { email, status } = parsed.data;
  if (email === ownerEmail()) {
    return fail("The owner account cannot be changed.", 400);
  }

  const ref = getDb().collection("admins").doc(email);
  const snap = await ref.get();
  if (!snap.exists) return fail("That admin was not found.", 404);

  await ref.set(
    status === "revoked"
      ? {
          status,
          revokedBy: admin.email,
          revokedAt: FieldValue.serverTimestamp(),
        }
      : { status, revokedBy: null, revokedAt: null },
    { merge: true }
  );

  await writeAudit({
    adminEmail: admin.email,
    action: status === "revoked" ? "admin.revoke" : "admin.restore",
    targetType: "admin",
    targetId: email,
    summary:
      status === "revoked"
        ? `Revoked admin access for ${email}`
        : `Restored admin access for ${email}`,
  });

  return NextResponse.json({ ok: true });
}
