import { FieldValue, type Transaction } from "firebase-admin/firestore";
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

function auditData(entry: AuditEntry) {
  return {
    ...entry,
    adminUid: entry.adminUid ?? null,
    reason: entry.reason ?? null,
    before: entry.before ?? null,
    after: entry.after ?? null,
    at: FieldValue.serverTimestamp(),
  };
}

/* Who did what, to which record, and when. Never put personal data in summary. */
export async function writeAudit(entry: AuditEntry): Promise<void> {
  await getDb().collection("auditLogs").add(auditData(entry));
}

/*
  Same record, but written inside a database transaction: the change and its
  audit entry are saved together or not at all, so a change can never exist
  without its history.
*/
export function writeAuditInTx(tx: Transaction, entry: AuditEntry): void {
  tx.set(getDb().collection("auditLogs").doc(), auditData(entry));
}
