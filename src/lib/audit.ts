import { FieldValue } from "firebase-admin/firestore";
import { getDb } from "@/lib/firebase-admin";

export interface AuditEntry {
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

/* Who did what, to which record, and when. */
export async function writeAudit(entry: AuditEntry): Promise<void> {
  await getDb()
    .collection("auditLogs")
    .add({
      ...entry,
      before: entry.before ?? null,
      after: entry.after ?? null,
      at: FieldValue.serverTimestamp(),
    });
}
