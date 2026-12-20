import { FieldValue, type DocumentData } from "firebase-admin/firestore";
import { writeAuditInTx } from "@/lib/audit";
import { getDb } from "@/lib/firebase-admin";
import type { Gender } from "@/lib/gender";
import { ALL_HOSTELS, cleanHostel, pickHostel } from "@/lib/hostels";
import { formatName } from "@/lib/names";

export interface PendingFamily {
  participantDocId: string;
  participantId: string;
  familyId: string | null;
  name: string;
  phone: string | null;
  children: number;
  assembly: string;
  attendeeType: string;
}

export interface HostelOverview {
  /* Per hostel: families and people (guardian + active children). */
  hostels: { name: string; families: number; people: number }[];
  allocatedFamilies: number;
  pending: PendingFamily[];
}

/*
  Reads everything once (same scale as the Excel export) and groups by family.
  Revoked registrations are ignored.
*/
export async function loadHostelOverview(): Promise<HostelOverview> {
  const db = getDb();
  const [pSnap, gSnap] = await Promise.all([
    db.collection("participants").get(),
    db.collection("groups").get(),
  ]);

  type Person = DocumentData & { id: string };
  const people: Person[] = pSnap.docs.map((d) => ({ ...d.data(), id: d.id }));
  const byGroup = new Map<string, Person[]>();
  for (const p of people) {
    if (p.status === "revoked") continue;
    const key = String(p.groupId);
    byGroup.set(key, [...(byGroup.get(key) ?? []), p]);
  }

  const counts = new Map(ALL_HOSTELS.map((h) => [h, { families: 0, people: 0 }]));
  const pending: PendingFamily[] = [];
  let allocatedFamilies = 0;

  for (const g of gSnap.docs) {
    const group = g.data();
    if (group.status === "revoked") continue;
    const members = byGroup.get(g.id) ?? [];
    const guardian = members.find((m) => m.type === "adult");
    if (!guardian) continue;

    const hostel = cleanHostel(group.hostel);
    if (hostel) {
      const c = counts.get(hostel)!;
      c.families += 1;
      c.people += members.length;
      allocatedFamilies += 1;
    } else {
      pending.push({
        participantDocId: guardian.id,
        participantId: String(guardian.participantId ?? ""),
        familyId: group.familyId ? String(group.familyId) : null,
        name: formatName(
          `${String(guardian.firstName ?? "")} ${String(guardian.lastName ?? "")}`.trim()
        ),
        phone: guardian.phone ? String(guardian.phone) : null,
        children: members.filter((m) => m.type === "child").length,
        assembly: String(group.assembly ?? ""),
        attendeeType: group.attendeeType === "invitee" ? "invitee" : "member",
      });
    }
    /* A family with no hostel yet is listed. Choosing a gender allocates it. */
  }

  pending.sort((a, b) => a.participantId.localeCompare(b.participantId));

  return {
    hostels: ALL_HOSTELS.map((name) => ({ name, ...counts.get(name)! })),
    allocatedFamilies,
    pending,
  };
}

export class HostelError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "HostelError";
  }
}

/*
  Quick path for the backfill: set a guardian's gender and allocate the
  family's hostel in ONE transaction, with an audit entry. Safe to repeat:
  a hostel that already fits the gender is kept, so nobody is ever moved by
  a second click or a re-run.
*/
export async function setGuardianGender(input: {
  participantDocId: string;
  gender: Gender;
  actor: { uid: string; email: string };
}): Promise<{ hostel: string; changed: boolean }> {
  const db = getDb();
  const ref = db.collection("participants").doc(input.participantDocId);

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const p = snap.data();
    if (!snap.exists || !p) throw new HostelError(404, "Participant not found.");
    if (p.type !== "adult") {
      throw new HostelError(422, "Gender is set on the parent / guardian record.");
    }
    const groupRef = db.collection("groups").doc(String(p.groupId));
    const groupSnap = await tx.get(groupRef);
    const group = groupSnap.data();
    if (!groupSnap.exists || !group) throw new HostelError(404, "Family not found.");
    if (p.status === "revoked" || group.status === "revoked") {
      throw new HostelError(409, "This registration is revoked. Restore it first.");
    }

    const currentHostel = cleanHostel(group.hostel);
    const hostel = pickHostel(input.gender, currentHostel);
    const genderChanged = p.gender !== input.gender;
    const hostelChanged = hostel !== currentHostel;
    if (!genderChanged && !hostelChanged) return { hostel, changed: false };

    if (genderChanged) {
      tx.update(ref, {
        gender: input.gender,
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: input.actor.email,
      });
    }
    if (hostelChanged) tx.update(groupRef, { hostel });

    writeAuditInTx(tx, {
      adminEmail: input.actor.email,
      adminUid: input.actor.uid,
      action: "participant.edit",
      targetType: "participant",
      targetId: String(p.participantId),
      summary: "Edited gender (hostel allocated)",
      before: { gender: p.gender ?? null, hostel: currentHostel },
      after: { gender: input.gender, hostel },
    });

    return { hostel, changed: true };
  });
}
