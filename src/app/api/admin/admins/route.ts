import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAdmin, ownerEmail, toStatus } from "@/lib/admin-auth";
import { writeAudit } from "@/lib/audit";
import { getAdminAuth, getDb } from "@/lib/firebase-admin";
import { isSameOrigin } from "@/lib/request-guard";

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
  action: z.enum(["suspend", "reactivate", "revoke", "reapprove"]),
});

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

async function requireOwner(request: Request) {
  if (!isSameOrigin(request)) {
    return { admin: null, error: fail("Invalid request.", 403) };
  }
  const admin = await getCurrentAdmin();
  if (!admin) return { admin: null, error: fail("Please sign in again.", 401) };
  if (!admin.isOwner) {
    return { admin: null, error: fail("Only the owner can do this.", 403) };
  }
  return { admin, error: null };
}

export async function POST(request: Request) {
  const { admin, error } = await requireOwner(request);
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
  const current = snap.exists ? toStatus(snap.data()?.status) : null;
  if (current === "invited" || current === "active") {
    return fail("This email is already approved.", 409);
  }
  if (current === "suspended") {
    return fail("This admin is suspended. Use Reactivate instead.", 409);
  }

  await ref.set(
    {
      email,
      status: "invited",
      addedBy: admin.email,
      addedAt: FieldValue.serverTimestamp(),
      suspendedBy: null,
      suspendedAt: null,
      revokedBy: null,
      revokedAt: null,
    },
    { merge: true }
  );

  await writeAudit({
    adminEmail: admin.email,
    adminUid: admin.uid,
    action: current === "revoked" ? "admin.reapprove" : "admin.approve",
    targetType: "admin",
    targetId: email,
    summary: `Approved ${email} as an admin`,
  });

  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request) {
  const { admin, error } = await requireOwner(request);
  if (!admin) return error;

  const parsed = changeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid request.", 422);
  }

  const { email, action } = parsed.data;
  if (email === ownerEmail()) {
    return fail("The owner account cannot be changed.", 400);
  }

  const ref = getDb().collection("admins").doc(email);
  const snap = await ref.get();
  if (!snap.exists) return fail("That admin was not found.", 404);

  const data = snap.data() ?? {};
  const current = toStatus(data.status);
  const uid = data.uid ? String(data.uid) : null;
  const now = FieldValue.serverTimestamp();

  let update: Record<string, unknown>;
  let summary: string;

  if (action === "suspend" && (current === "invited" || current === "active")) {
    update = { status: "suspended", suspendedBy: admin.email, suspendedAt: now };
    summary = `Suspended admin access for ${email}`;
  } else if (action === "reactivate" && current === "suspended") {
    update = {
      status: uid ? "active" : "invited",
      suspendedBy: null,
      suspendedAt: null,
    };
    summary = `Reactivated admin access for ${email}`;
  } else if (action === "revoke" && current !== "revoked") {
    update = { status: "revoked", revokedBy: admin.email, revokedAt: now };
    summary = `Revoked admin access for ${email}`;
  } else if (action === "reapprove" && current === "revoked") {
    update = { status: "invited", revokedBy: null, revokedAt: null };
    summary = `Approved ${email} again as an admin`;
  } else {
    return fail("That change is not allowed for this admin right now.", 409);
  }

  await ref.set(update, { merge: true });

  /* Ends any sign-in the person already has. */
  if (uid && (action === "suspend" || action === "revoke")) {
    await getAdminAuth()
      .revokeRefreshTokens(uid)
      .catch(() => undefined);
  }

  await writeAudit({
    adminEmail: admin.email,
    adminUid: admin.uid,
    action: `admin.${action}`,
    targetType: "admin",
    targetId: email,
    summary,
    before: { status: current },
    after: { status: update.status as string },
  });

  return NextResponse.json({ ok: true });
}
