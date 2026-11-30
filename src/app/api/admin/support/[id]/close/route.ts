import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { writeAudit } from "@/lib/audit";
import { isSameOrigin } from "@/lib/request-guard";
import { closeTicket } from "@/lib/support";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: Ctx) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ ok: false, error: "Invalid origin." }, { status: 403 });
  }

  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await ctx.params;
  const ticketId = id.trim().toUpperCase();

  const ticket = await closeTicket(ticketId, admin.email);
  if (!ticket) {
    return NextResponse.json({ ok: false, error: "Ticket not found." }, { status: 404 });
  }

  await writeAudit({
    adminEmail: admin.email,
    adminUid: admin.uid,
    action: "support.close",
    targetType: "supportTicket",
    targetId: ticketId,
    summary: "Closed support ticket",
  });

  return NextResponse.json({ ok: true, ticket });
}
