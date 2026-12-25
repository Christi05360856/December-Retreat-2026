import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { getDb } from "@/lib/firebase-admin";
import { cleanHostel, pickHostel } from "@/lib/hostels";
import {
  formatFamilyId,
  formatParticipantId,
  normalizeNameKey,
  surnameToPrefix,
} from "@/lib/ids";
import { buildSearchTokens, newSortableId } from "@/lib/record-keys";
import type { CardPerson, FamilyCard } from "@/lib/types";
import type { RegistrationInput } from "@/lib/validation";

export class RegistrationConflictError extends Error {
  readonly code: "ALREADY_REGISTERED" | "CHILDREN_ALREADY_REGISTERED";
  readonly childIndexes: number[];

  constructor(
    code: "ALREADY_REGISTERED" | "CHILDREN_ALREADY_REGISTERED",
    childIndexes: number[] = []
  ) {
    super(code);
    this.name = "RegistrationConflictError";
    this.code = code;
    this.childIndexes = childIndexes;
  }
}

export function lockId(parts: (string | number)[]): string {
  return createHash("sha256").update(parts.join("|")).digest("hex");
}

export async function loadFamilyCard(
  groupId: string
): Promise<FamilyCard | null> {
  const db = getDb();
  const [groupSnap, participantsSnap] = await Promise.all([
    db.collection("groups").doc(groupId).get(),
    db.collection("participants").where("groupId", "==", groupId).get(),
  ]);

  if (!groupSnap.exists) return null;
  const group = groupSnap.data();
  if (!group) return null;

  /* A revoked child is left off the card. */
  const people = participantsSnap.docs
    .map((d) => d.data())
    .filter((p) => p.type === "adult" || p.status !== "revoked")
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
    familyId: group.familyId ? String(group.familyId) : null,
    status:
      group.status === "revoked" || guardian.status === "revoked"
        ? "revoked"
        : "active",
    hostel: cleanHostel(group.hostel),
    guardian: toPerson(guardian),
    children: people.filter((p) => p.type === "child").map(toPerson),
  };
}

type TransactionResult = { groupId: string; card: FamilyCard | null };

export async function createRegistration(
  input: RegistrationInput
): Promise<FamilyCard> {
  const db = getDb();
  const { guardian, children, requestKey } = input;
  const prefix = surnameToPrefix(guardian.lastName);
  const hasChildren = children.length > 0;

  const requestRef = db.collection("requests").doc(requestKey);
  const participantCounterRef = db
    .collection("counters")
    .doc("participant_all");
  const familyCounterRef = db.collection("counters").doc("family_all");

  const guardianLockId = lockId([
    "adult",
    normalizeNameKey(guardian.firstName),
    normalizeNameKey(guardian.lastName),
    /* Same key as before when a phone is given; name-only when it is not. */
    guardian.phone ?? "",
  ]);
  const guardianLockRef = db.collection("uniques").doc(guardianLockId);

  const childLocks = children.map((child) => {
    /*
      With a birthday the key is global, as before. Without one it is tied to
      this guardian, so the same child cannot be entered twice by the same
      parent, but different families can have a child with the same name.
    */
    const id = lockId(
      child.dobMonth !== null && child.dobDay !== null
        ? [
            "child",
            normalizeNameKey(child.firstName),
            normalizeNameKey(child.lastName),
            child.dobMonth,
            child.dobDay,
          ]
        : [
            "child",
            normalizeNameKey(child.firstName),
            normalizeNameKey(child.lastName),
            "nodob",
            guardianLockId,
          ]
    );
    return { id, ref: db.collection("uniques").doc(id) };
  });

  const result = await db.runTransaction(
    async (tx): Promise<TransactionResult> => {
      const refs = [
        requestRef,
        participantCounterRef,
        guardianLockRef,
        ...childLocks.map((lock) => lock.ref),
      ];
      if (hasChildren) refs.push(familyCounterRef);

      const snaps = await tx.getAll(...refs);
      const requestSnap = snaps[0];
      const participantCounter = snaps[1];
      const guardianLockSnap = snaps[2];
      const childLockSnaps = snaps.slice(3, 3 + children.length);
      const familyCounter = hasChildren ? snaps[3 + children.length] : undefined;

      if (requestSnap.exists) {
        return { groupId: String(requestSnap.data()?.groupId), card: null };
      }

      if (guardianLockSnap.exists) {
        throw new RegistrationConflictError("ALREADY_REGISTERED");
      }

      const duplicateChildren = childLockSnaps.flatMap((snap, index) =>
        snap.exists ? [index] : []
      );
      if (duplicateChildren.length > 0) {
        throw new RegistrationConflictError(
          "CHILDREN_ALREADY_REGISTERED",
          duplicateChildren
        );
      }

      const firstSequence = Number(participantCounter.data()?.next ?? 1);
      const familySequence = Number(familyCounter?.data()?.next ?? 1);
      const familyId = hasChildren
        ? formatFamilyId(prefix, familySequence)
        : null;

      const groupRef = db.collection("groups").doc(newSortableId());
      const guardianRef = db.collection("participants").doc(newSortableId());
      const createdAt = FieldValue.serverTimestamp();
      const guardianParticipantId = formatParticipantId(prefix, firstSequence);

      const attendeeType = guardian.attendeeType;
      /* Whole family shares one hostel, chosen by the guardian's gender. */
      const hostel = pickHostel(guardian.gender, null);
      const region = attendeeType === "member" ? guardian.region : "";
      const assembly = attendeeType === "member" ? guardian.assembly : "";

      const shared = {
        groupId: groupRef.id,
        familyId,
        prefix,
        attendeeType,
        assembly,
        region,
        status: "active",
        createdAt,
      };

      tx.set(groupRef, {
        familyId,
        kind: hasChildren ? "family" : "individual",
        childCount: children.length,
        guardianRef: guardianRef.id,
        attendeeType,
        assembly,
        region,
        hostel,
        status: "active",
        createdAt,
      });

      tx.set(guardianRef, {
        ...shared,
        participantId: guardianParticipantId,
        sequence: firstSequence,
        type: "adult",
        firstName: guardian.firstName,
        lastName: guardian.lastName,
        phone: guardian.phone,
        email: guardian.email ?? null,
        gender: guardian.gender,
        dobMonth: guardian.dobMonth,
        dobDay: guardian.dobDay,
        guardianRef: null,
        lockId: guardianLockId,
        searchTokens: buildSearchTokens({
          firstName: guardian.firstName,
          lastName: guardian.lastName,
          participantId: guardianParticipantId,
          phone: guardian.phone,
        }),
      });
      tx.set(guardianLockRef, { groupId: groupRef.id, createdAt });

      const cardChildren: CardPerson[] = [];
      children.forEach((child, index) => {
        const sequence = firstSequence + 1 + index;
        const participantId = formatParticipantId(prefix, sequence);
        const lock = childLocks[index];

        tx.set(db.collection("participants").doc(newSortableId()), {
          ...shared,
          participantId,
          sequence,
          type: "child",
          firstName: child.firstName,
          lastName: child.lastName,
          phone: null,
          email: null,
          dobMonth: child.dobMonth,
          dobDay: child.dobDay,
          guardianRef: guardianRef.id,
          lockId: lock.id,
          searchTokens: buildSearchTokens({
            firstName: child.firstName,
            lastName: child.lastName,
            participantId,
          }),
        });
        tx.set(lock.ref, { groupId: groupRef.id, createdAt });

        cardChildren.push({
          participantId,
          firstName: child.firstName,
          lastName: child.lastName,
        });
      });

      tx.set(participantCounterRef, {
        next: firstSequence + 1 + children.length,
      });
      if (hasChildren) {
        tx.set(familyCounterRef, { next: familySequence + 1 });
      }
      tx.set(requestRef, { groupId: groupRef.id, createdAt });

      return {
        groupId: groupRef.id,
        card: {
          groupId: groupRef.id,
          familyId,
          status: "active",
          hostel,
          guardian: {
            participantId: guardianParticipantId,
            firstName: guardian.firstName,
            lastName: guardian.lastName,
          },
          children: cardChildren,
        },
      };
    },
    { maxAttempts: 25 }
  );

  if (result.card) return result.card;

  const card = await loadFamilyCard(result.groupId);
  if (!card) throw new Error("Registration saved but could not be loaded");
  return card;
    }
