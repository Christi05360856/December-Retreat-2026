import { toIso } from "@/lib/admin-format";
import { getDb } from "@/lib/firebase-admin";

export const ACTIVITY_PAGE_SIZE = 50;

export interface ActivityRow {
  id: string;
  at: string | null;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  reason: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}

export interface ActivityPage {
  rows: ActivityRow[];
  nextCursor: string | null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/* Read-only: newest first, one page at a time. */
export async function loadActivity(after: string): Promise<ActivityPage> {
  const col = getDb().collection("auditLogs");
  let query = col.orderBy("at", "desc").limit(ACTIVITY_PAGE_SIZE + 1);

  if (after) {
    const cursor = await col.doc(after).get();
    if (cursor.exists) query = query.startAfter(cursor);
  }

  const snap = await query.get();
  const docs = snap.docs.slice(0, ACTIVITY_PAGE_SIZE);

  const rows = docs.map((d): ActivityRow => {
    const a = d.data();
    return {
      id: d.id,
      at: toIso(a.at),
      adminEmail: String(a.adminEmail ?? ""),
      action: String(a.action ?? ""),
      targetType: String(a.targetType ?? ""),
      targetId: String(a.targetId ?? ""),
      summary: String(a.summary ?? ""),
      reason: a.reason ? String(a.reason) : null,
      before: asRecord(a.before),
      after: asRecord(a.after),
    };
  });

  return {
    rows,
    nextCursor:
      snap.docs.length > ACTIVITY_PAGE_SIZE ? docs[docs.length - 1].id : null,
  };
}
