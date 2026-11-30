import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getTicketById, listMessages } from "@/lib/support";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await ctx.params;
  const ticketId = id.trim().toUpperCase();

  try {
    const ticket = await getTicketById(ticketId);
    if (!ticket) {
      return NextResponse.json({ ok: false, error: "Ticket not found." }, { status: 404 });
    }
    const messages = await listMessages(ticketId);
    return NextResponse.json({ ok: true, ticket, messages });
  } catch (err) {
    console.error("Get support ticket failed:", err);
    return NextResponse.json(
      { ok: false, error: "Could not load ticket." },
      { status: 500 }
    );
  }
}
