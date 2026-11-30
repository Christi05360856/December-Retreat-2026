import { NextResponse } from "next/server";
import { clientIp, allowAction } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request-guard";
import {
  createTicket,
  findActiveTicketForSession,
  generateSessionToken,
  parseContactInput,
  sanitizeMessage,
} from "@/lib/support";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ ok: false, error: "Invalid origin." }, { status: 403 });
  }

  const ip = clientIp(request);
  const allowed = await allowAction("support-ticket-create", ip, 5, 3600);
  if (!allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many requests. Please try again later." },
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
  const emailRaw = typeof data.email === "string" ? data.email : "";
  const phoneRaw = typeof data.phone === "string" ? data.phone : "";
  const messageRaw = typeof data.message === "string" ? data.message : "";
  let sessionToken =
    typeof data.sessionToken === "string" && data.sessionToken.length >= 16
      ? data.sessionToken
      : generateSessionToken();

  const parsed = parseContactInput(emailRaw, phoneRaw);
  if (parsed.error) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: 422 });
  }

  const existing = await findActiveTicketForSession(sessionToken);
  if (existing) {
    return NextResponse.json({
      ok: true,
      ticket: existing,
      sessionToken,
      resumed: true,
    });
  }

  if (!sessionToken || sessionToken.length < 16) {
    sessionToken = generateSessionToken();
  }

  const firstMessage = messageRaw ? sanitizeMessage(messageRaw) : null;

  try {
    const result = await createTicket({
      email: parsed.email,
      phone: parsed.phone,
      sessionToken,
      firstMessage,
    });

    return NextResponse.json({
      ok: true,
      ticket: result.ticket,
      sessionToken: result.sessionToken,
      resumed: false,
    });
  } catch (err) {
    console.error("Create support ticket failed:", err);
    return NextResponse.json(
      { ok: false, error: "Could not start the conversation. Please try again." },
      { status: 500 }
    );
  }
}
