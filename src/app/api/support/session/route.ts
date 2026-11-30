import { NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/request-guard";
import {
  findActiveTicketForSession,
  getTicketForSession,
  listMessages,
} from "@/lib/support";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ ok: false, error: "Invalid origin." }, { status: 403 });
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
  const ticketId =
    typeof data.ticketId === "string" ? data.ticketId.trim().toUpperCase() : "";

  if (!sessionToken || sessionToken.length < 16) {
    return NextResponse.json({ ok: true, ticket: null, messages: [] });
  }

  try {
    let ticket = null;
    if (ticketId) {
      ticket = await getTicketForSession(ticketId, sessionToken);
    }
    if (!ticket) {
      ticket = await findActiveTicketForSession(sessionToken);
    }

    if (!ticket) {
      return NextResponse.json({ ok: true, ticket: null, messages: [] });
    }

    const messages = await listMessages(ticket.ticketId);
    return NextResponse.json({ ok: true, ticket, messages });
  } catch (err) {
    console.error("Support session resume failed:", err);
    return NextResponse.json(
      { ok: false, error: "Could not load conversation." },
      { status: 500 }
    );
  }
}
