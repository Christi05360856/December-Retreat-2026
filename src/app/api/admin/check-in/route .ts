import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { CheckInError, checkInParticipant } from "@/lib/check-in";
import { isSameOrigin } from "@/lib/request-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  registrationNumber: z
    .string()
    .trim()
    .min(2, "Enter a registration number.")
    .max(60, "Registration number is too long."),
  undo: z.boolean().optional(),
});

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

/* On-site check-in for registration staff. Any approved admin may use this. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail("Invalid request.", 403);

  const admin = await getCurrentAdmin();
  if (!admin) return fail("Please sign in again.", 401);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail(
      parsed.error.issues[0]?.message ?? "Enter a registration number.",
      422
    );
  }

  try {
    const result = await checkInParticipant({
      registrationNumber: parsed.data.registrationNumber,
      actor: { uid: admin.uid, email: admin.email },
      undo: parsed.data.undo === true,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof CheckInError) {
      return fail(error.message, error.status);
    }
    console.error(
      "Check-in failed:",
      error instanceof Error ? error.message : "unknown error"
    );
    return fail("We could not complete check-in. Please try again.", 500);
  }
}
