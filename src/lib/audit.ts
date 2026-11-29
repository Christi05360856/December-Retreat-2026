import { FieldValue } from "firebase-admin/firestore";
import { getDb } from "@/lib/firebase-admin";

export interface AuditEntry {
  adminEmail: string;
  adminUid?: string | null;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  reason?: string | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

/* Who did what, to which record, and when. Never put personal data in summary. */
export async function writeAudit(entry: AuditEntry): Promise<void> {
  await getDb()
    .collection("auditLogs")
    .add({
      ...entry,
      adminUid: entry.adminUid ?? null,
      reason: entry.reason ?? null,
      before: entry.before ?? null,
      after: entry.after ?? null,
      at: FieldValue.serverTimestamp(),
    });
}
