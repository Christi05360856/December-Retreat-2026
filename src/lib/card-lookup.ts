import { getDb } from "@/lib/firebase-admin";
import { normalizeNameKey } from "@/lib/ids";
import { normalizePhone } from "@/lib/validation";

/*
  Finds the family/group a registration card belongs to, so the visitor can be
  sent to their card page. Returns the groupId, or null when nothing matches.
  Revoked registrations are treated as "not found".
*/

/* "okafor 14", "OKAFOR_014", "adebayo_fam-7" -> canonical card number or null */
export function parseCardNumber(raw: string): { id: string; family: boolean } | null {
  const text = raw.trim().toUpperCase().replace(/\s+/g, "_");
  const family = /^([A-Z]{1,20})_FAM-?(\d{1,6})$/.exec(text);
  if (family) {
    return { id: `${family[1]}_FAM-${family[2].padStart(2, "0")}`, family: true };
  }
  const person = /^([A-Z]{1,20})_(\d{1,6})$/.exec(text);
  if (person) {
    return { id: `${person[1]}_${person[2].padStart(3, "0")}`, family: false };
  }
  return null;
}

export async function findGroupByCardNumber(raw: string): Promise<string | null> {
  const parsed = parseCardNumber(raw);
  if (!parsed) return null;
  const db = getDb();

  if (parsed.family) {
    const snap = await db
      .collection("groups")
      .where("familyId", "==", parsed.id)
      .limit(1)
      .get();
    const doc = snap.docs[0];
    return doc && doc.data().status !== "revoked" ? doc.id : null;
  }

  const snap = await db
    .collection("participants")
    .where("participantId", "==", parsed.id)
    .limit(1)
    .get();
  const p = snap.docs[0]?.data();
  if (!p || p.status === "revoked" || !p.groupId) return null;
  return String(p.groupId);
}

/* Name must match the parent / guardian who registered, in either order. */
export async function findGroupByNameAndPhone(
  fullName: string,
  rawPhone: string
): Promise<string | null> {
  const phone = normalizePhone(rawPhone);
  const nameKey = normalizeNameKey(fullName);
  if (!phone || nameKey.length < 2) return null;

  const snap = await getDb()
    .collection("participants")
    .where("phone", "==", phone)
    .get();

  for (const doc of snap.docs) {
    const p = doc.data();
    if (p.type !== "adult" || p.status === "revoked" || !p.groupId) continue;
    const first = normalizeNameKey(String(p.firstName ?? ""));
    const last = normalizeNameKey(String(p.lastName ?? ""));
    if (nameKey === first + last || nameKey === last + first) {
      return String(p.groupId);
    }
  }
  return null;
}
