import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { isSameOrigin } from "@/lib/request-guard";
import { TagError, deleteTag, updateTag, updateTagSchema } from "@/lib/workforce";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ID = /^[A-Za-z0-9]{10,40}$/;

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isSameOrigin(request)) return fail("Invalid request.", 403);
  const admin = await getCurrentAdmin();
  if (!admin) return fail("Please sign in again.", 401);
  const { id } = await params;
  if (!ID.test(id)) return fail("Tag not found.", 404);

  const parsed = updateTagSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid request.", 422);
  }

  try {
    await updateTag({ id, ...parsed.data, actor: { uid: admin.uid, email: admin.email } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof TagError) return fail(error.message, error.status);
    console.error("Edit tag failed:", error instanceof Error ? error.message : "unknown error");
    return fail("We could not save this. Please try again.", 500);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isSameOrigin(request)) return fail("Invalid request.", 403);
  const admin = await getCurrentAdmin();
  if (!admin) return fail("Please sign in again.", 401);
  const { id } = await params;
  if (!ID.test(id)) return fail("Tag not found.", 404);

  try {
    await deleteTag({ id, actor: { uid: admin.uid, email: admin.email } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete tag failed:", error instanceof Error ? error.message : "unknown error");
    return fail("We could not delete this. Please try again.", 500);
  }
}
