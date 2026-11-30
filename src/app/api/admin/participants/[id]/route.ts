import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { EditError, editParticipant } from "@/lib/participant-edit";
import { isSameOrigin } from "@/lib/request-guard";
import { editRequestSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fail(error: string, status: number, issues?: unknown) {
  return NextResponse.json({ ok: false, error, issues }, { status });
}

/* Edit one participant. Any approved admin may do this. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isSameOrigin(request)) return fail("Invalid request.", 403);

  const admin = await getCurrentAdmin();
  if (!admin) return fail("Please sign in again.", 401);

  const { id } = await params;
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return fail("Participant not found.", 404);

  const parsed = editRequestSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid request.", 422);
  }

  try {
    const result = await editParticipant({
      id,
      actor: { uid: admin.uid, email: admin.email },
      fields: parsed.data.fields,
      expectedUpdatedAt: parsed.data.expectedUpdatedAt,
      reason: parsed.data.reason || undefined,
    });
    return NextResponse.json({ ok: true, changed: result.changed });
  } catch (error) {
    if (error instanceof EditError) {
      return fail(error.message, error.status, error.issues);
    }
    console.error(
      "Participant edit failed:",
      error instanceof Error ? error.message : "unknown error"
    );
    return fail("We could not save the changes. Please try again.", 500);
  }
}
