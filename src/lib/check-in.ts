import { FieldValue } from "firebase-admin/firestore";
import { writeAudit } from "@/lib/audit";
import { toIso } from "@/lib/admin-format";
import { parseCardNumber } from "@/lib/card-lookup";
import { getDb } from "@/lib/firebase-admin";
import { formatName } from "@/lib/validation";
import type { CheckInPerson, CheckInResult } from "@/lib/check-in-types";

export type { CheckInPerson, CheckInResult } from "@/lib/check-in-types";

export class CheckInError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "CheckInError";
  }
}

export interface CheckInActor {
  uid: string;
  email: string;
}

function resolveAttendeeType(p: FirebaseFirestore.DocumentData): string {
  return p.attendeeType === "invitee" ? "invitee" : "member";
}

function toPerson(
  id: string,
  p: FirebaseFirestore.DocumentData,
  hostel: string | null
): CheckInPerson {
  return {
    id,
    participantId: String(p.participantId ?? ""),
    firstName: String(p.firstName ?? ""),
    lastName: String(p.lastName ?? ""),
    type: p.type === "child" ? "child" : "adult",
    status: String(p.status ?? "active"),
    assembly: String(p.assembly ?? ""),
    region: String(p.region ?? ""),
    attendeeType: resolveAttendeeType(p),
    phone: p.phone ? String(p.phone) : null,
    hostel,
    checkedIn: Boolean(p.checkedIn),
    checkedInAt: toIso(p.checkedInAt),
    checkedInBy: p.checkedInBy ? String(p.checkedInBy) : null,
  };
}

async function findParticipantDoc(rawId: string) {
  const db = getDb();
  const trimmed = rawId.trim();
  const parsed = parseCardNumber(trimmed);

  /* Prefer canonical participantId (e.g. OKAFOR_014). Family IDs are not used for check-in. */
  if (parsed?.family) {
    throw new CheckInError(
      422,
      "Enter a person registration number (e.g. OKAFOR_014), not a family ID."
    );
  }

  const participantId = parsed ? parsed.id : trimmed.toUpperCase();

  const byId = await db
    .collection("participants")
    .where("participantId", "==", participantId)
    .limit(1)
    .get();

  if (!byId.empty) {
    return byId.docs[0];
  }

  /* Fallback: allow Firestore document id if staff paste it. */
  if (/^[A-Za-z0-9]{10,40}$/.test(trimmed)) {
    const snap = await db.collection("participants").doc(trimmed).get();
    if (snap.exists) return snap;
  }

  return null;
}

async function loadFamily(
  groupId: string,
  excludeId: string,
  hostel: string | null
): Promise<CheckInPerson[]> {
  const snap = await getDb()
    .collection("participants")
    .where("groupId", "==", groupId)
    .get();

  return snap.docs
    .filter((d) => d.id !== excludeId)
    .sort((a, b) => Number(a.data().sequence) - Number(b.data().sequence))
    .map((d) => toPerson(d.id, d.data(), hostel));
}

/*
  Marks a registered person as present on site. Staff enter the registration
  number printed on the card. Revoked registrations cannot be checked in.
  Re-checking someone who is already in returns their details without changing
  the original timestamp (unless undo is requested).
*/
export async function checkInParticipant(input: {
  registrationNumber: string;
  actor: CheckInActor;
  undo?: boolean;
}): Promise<CheckInResult> {
  const doc = await findParticipantDoc(input.registrationNumber);
  if (!doc) {
    throw new CheckInError(
      404,
      "No registration found for that number. Check the spelling and try again."
    );
  }

  const p = doc.data()!;
  const groupId = String(p.groupId ?? "");
  if (!groupId) {
    throw new CheckInError(404, "This registration is incomplete.");
  }

  const groupSnap = await getDb().collection("groups").doc(groupId).get();
  const group = groupSnap.data();
  const hostel =
    group?.hostel && typeof group.hostel === "string" ? group.hostel : null;

  if (String(p.status ?? "active") === "revoked" || group?.status === "revoked") {
    throw new CheckInError(
      409,
      "This registration is revoked and cannot be checked in."
    );
  }

  const person = toPerson(doc.id, p, hostel);
  const family = await loadFamily(groupId, doc.id, hostel);

  if (input.undo) {
    if (!person.checkedIn) {
      throw new CheckInError(409, "This person is not checked in yet.");
    }
    await doc.ref.update({
      checkedIn: false,
      checkedInAt: null,
      checkedInBy: null,
      checkedInClearedAt: FieldValue.serverTimestamp(),
      checkedInClearedBy: input.actor.email,
    });
    await writeAudit({
      adminEmail: input.actor.email,
      adminUid: input.actor.uid,
      action: "participant.check_in_undo",
      targetType: "participant",
      targetId: person.participantId,
      summary: `Cleared on-site check-in for ${formatName(
        `${person.firstName} ${person.lastName}`
      )}`,
      before: { checkedIn: true, checkedInAt: person.checkedInAt },
      after: { checkedIn: false },
    });
    return {
      person: {
        ...person,
        checkedIn: false,
        checkedInAt: null,
        checkedInBy: null,
      },
      family,
      alreadyCheckedIn: false,
      action: "undone",
    };
  }

  if (person.checkedIn) {
    return {
      person,
      family,
      alreadyCheckedIn: true,
      action: "already",
    };
  }

  await doc.ref.update({
    checkedIn: true,
    checkedInAt: FieldValue.serverTimestamp(),
    checkedInBy: input.actor.email,
  });

  await writeAudit({
    adminEmail: input.actor.email,
    adminUid: input.actor.uid,
    action: "participant.check_in",
    targetType: "participant",
    targetId: person.participantId,
    summary: `Checked in ${formatName(
      `${person.firstName} ${person.lastName}`
    )} on site`,
    before: { checkedIn: false },
    after: { checkedIn: true },
  });

  const updated = await doc.ref.get();
  const after = toPerson(doc.id, updated.data()!, hostel);

  return {
    person: after,
    family,
    alreadyCheckedIn: false,
    action: "checked_in",
  };
}

/** Read-only lookup used when staff want to preview before confirming. */
export async function lookupForCheckIn(
  registrationNumber: string
): Promise<{ person: CheckInPerson; family: CheckInPerson[] }> {
  const doc = await findParticipantDoc(registrationNumber);
  if (!doc) {
    throw new CheckInError(
      404,
      "No registration found for that number. Check the spelling and try again."
    );
  }
  const p = doc.data()!;
  const groupId = String(p.groupId ?? "");
  const groupSnap = groupId
    ? await getDb().collection("groups").doc(groupId).get()
    : null;
  const hostel =
    groupSnap?.data()?.hostel && typeof groupSnap.data()?.hostel === "string"
      ? String(groupSnap.data()!.hostel)
      : null;
  const person = toPerson(doc.id, p, hostel);
  const family = groupId ? await loadFamily(groupId, doc.id, hostel) : [];
  return { person, family };
}
