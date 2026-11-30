import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { writeAudit } from "@/lib/audit";
import { isSameOrigin } from "@/lib/request-guard";
import { addAdminMessage } from "@/lib/support";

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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const data = body as Record<string, unknown>;
  const message = typeof data.message === "string" ? data.message : "";

  const result = await addAdminMessage(ticketId, admin.email, message);
  if ("error" in result) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: result.status }
    );
  }

  await writeAudit({
    adminEmail: admin.email,
    adminUid: admin.uid,
    action: "support.reply",
    targetType: "supportTicket",
    targetId: ticketId,
    summary: "Replied to support ticket",
  });

  return NextResponse.json({
    ok: true,
    ticket: result.ticket,
    message: result.message,
  });
}
