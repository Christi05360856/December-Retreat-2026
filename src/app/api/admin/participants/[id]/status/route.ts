import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAdmin } from "@/lib/admin-auth";
import {
  StatusError,
  changeRegistrationStatus,
} from "@/lib/participant-status";
import { isSameOrigin } from "@/lib/request-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  action: z.enum(["revoke", "restore"]),
  reason: z
    .string()
    .trim()
    .max(200, "Please keep the reason under 200 characters")
    .optional(),
});

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

/* Revoke or restore a registration. Any approved admin may do this. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isSameOrigin(request)) return fail("Invalid request.", 403);

  const admin = await getCurrentAdmin();
  if (!admin) return fail("Please sign in again.", 401);

  const { id } = await params;
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return fail("Participant not found.", 404);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid request.", 422);
  }
  const { action, reason } = parsed.data;

  /* A reason is required to revoke, so the history explains why. */
  if (action === "revoke" && (!reason || reason.length < 3)) {
    return fail("Please give a reason for revoking (at least 3 characters).", 422);
  }

  try {
    const result = await changeRegistrationStatus({
      id,
      action,
      actor: { uid: admin.uid, email: admin.email },
      reason: reason || undefined,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof StatusError) return fail(error.message, error.status);
    console.error(
      "Status change failed:",
      error instanceof Error ? error.message : "unknown error"
    );
    return fail("We could not save the change. Please try again.", 500);
  }
}
