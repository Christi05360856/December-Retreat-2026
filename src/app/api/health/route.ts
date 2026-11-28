import { NextResponse } from "next/server";
import { getDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await getDb().collection("counters").limit(1).get();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(
      "Health check failed:",
      error instanceof Error ? error.message : "unknown error"
    );
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
