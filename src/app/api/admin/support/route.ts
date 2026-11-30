import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { listTickets, type TicketStatus } from "@/lib/support";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const url = new URL(request.url);
  const status = (url.searchParams.get("status") || "all") as TicketStatus | "all";
  const query = url.searchParams.get("q") || "";

  try {
    const tickets = await listTickets({ status, query, limit: 150 });
    return NextResponse.json({ ok: true, tickets });
  } catch (err) {
    console.error("List support tickets failed:", err);
    return NextResponse.json(
      { ok: false, error: "Could not load tickets." },
      { status: 500 }
    );
  }
}
