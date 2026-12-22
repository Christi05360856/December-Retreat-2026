import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { isSameOrigin } from "@/lib/request-guard";
import { TagError, createTag, createTagSchema } from "@/lib/workforce";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

/* Add a worker's tag. Any approved admin. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail("Invalid request.", 403);
  const admin = await getCurrentAdmin();
  if (!admin) return fail("Please sign in again.", 401);

  const parsed = createTagSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid request.", 422);
  }

  try {
    const tag = await createTag({
      ...parsed.data,
      actor: { uid: admin.uid, email: admin.email },
    });
    return NextResponse.json({ ok: true, tag });
  } catch (error) {
    if (error instanceof TagError) return fail(error.message, error.status);
    console.error(
      "Create tag failed:",
      error instanceof Error ? error.message : "unknown error"
    );
    return fail("We could not save this. Please try again.", 500);
  }
}
