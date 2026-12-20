import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { HostelError, setGuardianGender } from "@/lib/admin-hostels";
import { GENDERS } from "@/lib/gender";
import { isSameOrigin } from "@/lib/request-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  participantDocId: z.string().regex(/^[A-Za-z0-9]{10,40}$/),
  gender: z.enum(GENDERS),
});

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

/* Set a guardian's gender and allocate the family's hostel. Any approved admin. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail("Invalid request.", 403);

  const admin = await getCurrentAdmin();
  if (!admin) return fail("Please sign in again.", 401);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Invalid request.", 422);

  try {
    const result = await setGuardianGender({
      ...parsed.data,
      actor: { uid: admin.uid, email: admin.email },
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof HostelError) return fail(error.message, error.status);
    console.error(
      "Set gender failed:",
      error instanceof Error ? error.message : "unknown error"
    );
    return fail("We could not save this. Please try again.", 500);
  }
}
