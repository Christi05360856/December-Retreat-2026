import { FieldValue } from "firebase-admin/firestore";
import { getDb } from "@/lib/firebase-admin";
import {
  formatFamilyId,
  formatParticipantId,
  surnameToPrefix,
} from "@/lib/ids";
import type { CardPerson, FamilyCard } from "@/lib/types";
import type { RegistrationInput } from "@/lib/validation";

export async function loadFamilyCard(
  groupId: string
): Promise<FamilyCard | null> {
  const db = getDb();
  const groupSnap = await db.collection("groups").doc(groupId).get();
  if (!groupSnap.exists) return null;
  const group = groupSnap.data();
  if (!group) return null;

  const snap = await db
    .collection("participants")
    .where("groupId", "==", groupId)
    .get();

  const people = snap.docs
    .map((d) => d.data())
    .sort((a, b) => Number(a.sequence) - Number(b.sequence));

  const toPerson = (p: FirebaseFirestore.DocumentData): CardPerson => ({
    participantId: String(p.participantId),
    firstName: String(p.firstName),
    lastName: String(p.lastName),
  });

  const guardian = people.find((p) => p.type === "adult");
  if (!guardian) return null;

  return {
    groupId,
    familyId: String(group.familyId),
    status: group.status === "revoked" ? "revoked" : "active",
    guardian: toPerson(guardian),
    children: people.filter((p) => p.type === "child").map(toPerson),
  };
}

export async function createRegistration(
  input: RegistrationInput
): Promise<FamilyCard> {
  const db = getDb();
  const { guardian, children, requestKey } = input;
  const prefix = surnameToPrefix(guardian.lastName);

  const requestRef = db.collection("requests").doc(requestKey);
  const participantCounterRef = db
    .collection("counters")
    .doc(`participant_${prefix}`);
  const familyCounterRef = db.collection("counters").doc(`family_${prefix}`);

  const groupId = await db.runTransaction(
    async (tx) => {
      const [requestSnap, participantCounter, familyCounter] =
        await Promise.all([
          tx.get(requestRef),
          tx.get(participantCounterRef),
          tx.get(familyCounterRef),
        ]);

      if (requestSnap.exists) {
        return String(requestSnap.data()?.groupId);
      }

      const firstSequence = Number(participantCounter.data()?.next ?? 1);
      const familySequence = Number(familyCounter.data()?.next ?? 1);
      const familyId = formatFamilyId(prefix, familySequence);

      const groupRef = db.collection("groups").doc();
      const guardianRef = db.collection("participants").doc();
      const createdAt = FieldValue.serverTimestamp();

      const shared = {
        groupId: groupRef.id,
        familyId,
        prefix,
        assembly: guardian.assembly,
        region: guardian.region,
        status: "active",
        createdAt,
      };

      tx.set(groupRef, {
        familyId,
        guardianRef: guardianRef.id,
        assembly: guardian.assembly,
        region: guardian.region,
        status: "active",
        createdAt,
      });

      tx.set(guardianRef, {
        ...shared,
        participantId: formatParticipantId(prefix, firstSequence),
        sequence: firstSequence,
        type: "adult",
        firstName: guardian.firstName,
        lastName: guardian.lastName,
        phone: guardian.phone,
        email: guardian.email ?? null,
        dobMonth: guardian.dobMonth,
        dobDay: guardian.dobDay,
        guardianRef: null,
      });

      children.forEach((child, index) => {
        const sequence = firstSequence + 1 + index;
        tx.set(db.collection("participants").doc(), {
          ...shared,
          participantId: formatParticipantId(prefix, sequence),
          sequence,
          type: "child",
          firstName: child.firstName,
          lastName: child.lastName,
          phone: null,
          email: null,
          dobMonth: child.dobMonth,
          dobDay: child.dobDay,
          guardianRef: guardianRef.id,
        });
      });

      tx.set(participantCounterRef, {
        next: firstSequence + 1 + children.length,
      });
      tx.set(familyCounterRef, { next: familySequence + 1 });
      tx.set(requestRef, { groupId: groupRef.id, createdAt });

      return groupRef.id;
    },
    { maxAttempts: 10 }
  );

  const card = await loadFamilyCard(groupId);
  if (!card) throw new Error("Registration saved but could not be loaded");
  return card;
}
