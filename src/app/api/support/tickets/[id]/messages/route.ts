import { NextResponse } from "next/server";
import { clientIp, allowAction } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request-guard";
import {
  addParticipantMessage,
  getTicketForSession,
  listMessages,
} from "@/lib/support";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const ticketId = id.trim().toUpperCase();
  const url = new URL(request.url);
  const sessionToken = url.searchParams.get("sessionToken") ?? "";

  if (!sessionToken || sessionToken.length < 16) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const ticket = await getTicketForSession(ticketId, sessionToken);
  if (!ticket) {
    return NextResponse.json({ ok: false, error: "Conversation not found." }, { status: 404 });
  }

  const messages = await listMessages(ticketId);
  return NextResponse.json({ ok: true, ticket, messages });
}

export async function POST(request: Request, ctx: Ctx) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ ok: false, error: "Invalid origin." }, { status: 403 });
  }

  const { id } = await ctx.params;
  const ticketId = id.trim().toUpperCase();

  const ip = clientIp(request);
  const allowed = await allowAction(`support-msg:${ticketId}`, ip, 40, 3600);
  if (!allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many messages. Please wait a moment." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const data = body as Record<string, unknown>;
  const sessionToken =
    typeof data.sessionToken === "string" ? data.sessionToken : "";
  const message = typeof data.message === "string" ? data.message : "";

  if (!sessionToken || sessionToken.length < 16) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const result = await addParticipantMessage(ticketId, sessionToken, message);
  if ("error" in result) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({
    ok: true,
    ticket: result.ticket,
    message: result.message,
  });
}
