import { FieldValue } from "firebase-admin/firestore";
import { toIso } from "@/lib/admin-format";
import { writeAuditInTx } from "@/lib/audit";
import { getDb } from "@/lib/firebase-admin";
import { isGender } from "@/lib/gender";
import { cleanHostel, pickHostel } from "@/lib/hostels";
import { normalizeNameKey } from "@/lib/ids";
import { buildSearchTokens } from "@/lib/record-keys";
import { lockId } from "@/lib/registration";
import {
  adultFieldsSchema,
  childFieldsSchema,
} from "@/lib/validation";

export class EditError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly issues: { path: string; message: string }[] = []
  ) {
    super(message);
    this.name = "EditError";
  }
}

export interface EditActor {
  uid: string;
  email: string;
}

/* Plain-English field names for the audit history. */
const LABELS: Record<string, string> = {
  firstName: "first name",
  lastName: "last name",
  phone: "phone",
  email: "email",
  gender: "gender",
  assembly: "assembly",
  region: "region",
  attendeeType: "member / invitee",
  dobMonth: "birth month",
  dobDay: "birth day",
};

function sameValue(a: unknown, b: unknown): boolean {
  return (a ?? null) === (b ?? null);
}

/*
  Edits one participant. Everything happens in ONE database transaction:
  the record, its duplicate lock, its search words, the family's assembly and
  region (for a guardian), and the audit entry. If anything fails, nothing is
  saved. Participant IDs never change, even if the surname does.
*/
export async function editParticipant(input: {
  id: string;
  actor: EditActor;
  fields: unknown;
  expectedUpdatedAt: string | null;
  reason?: string;
}): Promise<{ changed: string[] }> {
  const db = getDb();
  const ref = db.collection("participants").doc(input.id);

  const first = await ref.get();
  const firstData = first.data();
  if (!first.exists || !firstData) throw new EditError(404, "Participant not found.");
  const type = firstData.type === "child" ? "child" : "adult";

  /* Same rules as registration, so names are capitalised the same way. */
  const parsed = (type === "child" ? childFieldsSchema : adultFieldsSchema).safeParse(
    input.fields
  );
  if (!parsed.success) {
    throw new EditError(
      422,
      "Please check the highlighted fields.",
      parsed.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      }))
    );
  }
  const next = parsed.data as Record<string, unknown>;

  return db.runTransaction(async (tx) => {
    /* ---- All reads first ---- */
    const snap = await tx.get(ref);
    const p = snap.data();
    if (!snap.exists || !p) throw new EditError(404, "Participant not found.");
    if (p.type !== firstData.type) {
      throw new EditError(409, "This record changed. Please reload and try again.");
    }

    const groupRef = db.collection("groups").doc(String(p.groupId));
    const groupSnap = await tx.get(groupRef);

    if (p.status === "revoked" || groupSnap.data()?.status === "revoked") {
      throw new EditError(
        409,
        "This registration is revoked. Restore it before editing."
      );
    }
    if ((toIso(p.updatedAt) ?? null) !== (input.expectedUpdatedAt ?? null)) {
      throw new EditError(
        409,
        "Someone else changed this record while you were editing. Reload the page and try again."
      );
    }

    const keys =
      type === "child"
        ? ["firstName", "lastName", "dobMonth", "dobDay"]
        : [
            "firstName",
            "lastName",
            "phone",
            "email",
            "gender",
            "attendeeType",
            "assembly",
            "region",
            "dobMonth",
            "dobDay",
          ];

    const before: Record<string, unknown> = {};
    const after: Record<string, unknown> = {};
    for (const key of keys) {
      const oldValue =
        key === "attendeeType"
          ? p.attendeeType === "invitee"
            ? "invitee"
            : "member"
          : (p[key] ?? null);
      let newValue = next[key] ?? null;
      if (key === "attendeeType") {
        newValue = newValue === "invitee" ? "invitee" : "member";
      }
      /* Gender can be set or corrected here, but never cleared. */
      if (key === "gender" && newValue === null) newValue = oldValue;
      if (!sameValue(oldValue, newValue)) {
        before[key] = oldValue;
        after[key] = newValue;
      }
    }

    /* Invitees have no region or assembly. */
    if (type === "adult") {
      const nextType =
        (after.attendeeType as string | undefined) ??
        (p.attendeeType === "invitee" ? "invitee" : "member");
      if (nextType === "invitee") {
        if ((p.region ?? "") !== "") {
          before.region = p.region ?? "";
          after.region = "";
        }
        if ((p.assembly ?? "") !== "") {
          before.assembly = p.assembly ?? "";
          after.assembly = "";
        }
      }
    }

    /*
      Gender decides the family's hostel. A new or changed gender (re)allocates:
      an existing hostel that still fits the gender is kept, otherwise one is
      picked at random. This runs in the same transaction as the edit.
    */
    let hostelChange: { before: string | null; after: string } | null = null;
    if (type === "adult" && isGender(after.gender)) {
      const current = cleanHostel(groupSnap.data()?.hostel);
      const picked = pickHostel(after.gender, current);
      if (picked !== current) hostelChange = { before: current, after: picked };
    }

    const changed = Object.keys(after);
    if (changed.length === 0) return { changed };

    /* The duplicate lock follows the name (and phone for adults). */
    const merged = { ...p, ...after } as Record<string, unknown>;
    if (type === "adult" && merged.attendeeType === "invitee") {
      merged.region = "";
      merged.assembly = "";
    }
    const hasBirthday = merged.dobMonth != null && merged.dobDay != null;
    /* A child with no birthday is told apart by their parent's own lock. */
    let guardianLock = "";
    if (type === "child" && !hasBirthday) {
      const guardianSnap = await tx.get(
        db.collection("participants").doc(String(p.guardianRef))
      );
      guardianLock = String(guardianSnap.data()?.lockId ?? "");
    }
    const newLockId =
      type === "child"
        ? lockId(
            hasBirthday
              ? [
                  "child",
                  normalizeNameKey(String(merged.firstName)),
                  normalizeNameKey(String(merged.lastName)),
                  Number(merged.dobMonth),
                  Number(merged.dobDay),
                ]
              : [
                  "child",
                  normalizeNameKey(String(merged.firstName)),
                  normalizeNameKey(String(merged.lastName)),
                  "nodob",
                  guardianLock,
                ]
          )
        : lockId([
            "adult",
            normalizeNameKey(String(merged.firstName)),
            normalizeNameKey(String(merged.lastName)),
            merged.phone ? String(merged.phone) : "",
          ]);
    const lockChanged = newLockId !== p.lockId;
    const newLockRef = db.collection("uniques").doc(newLockId);
    const newLockSnap = lockChanged ? await tx.get(newLockRef) : null;
    if (newLockSnap?.exists) {
      throw new EditError(
        409,
        type === "child"
          ? "A child with this name (and birthday) is already registered."
          : "Another adult is already registered with this name and phone number (or with no phone number)."
      );
    }

    const familyMoves =
      type === "adult" &&
      ("region" in after || "assembly" in after || "attendeeType" in after);
    const childrenSnap = familyMoves
      ? await tx.get(db.collection("participants").where("groupId", "==", p.groupId))
      : null;
    const kids = (childrenSnap?.docs ?? []).filter((d) => d.id !== input.id);

    /* ---- Then all writes ---- */
    const update: Record<string, unknown> = {
      ...after,
      lockId: newLockId,
      searchTokens: buildSearchTokens({
        firstName: String(merged.firstName),
        lastName: String(merged.lastName),
        participantId: String(p.participantId),
        phone: type === "adult" && merged.phone ? String(merged.phone) : null,
      }),
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: input.actor.email,
    };
    tx.update(ref, update);

    if (lockChanged) {
      tx.delete(db.collection("uniques").doc(String(p.lockId)));
      tx.set(newLockRef, {
        groupId: String(p.groupId),
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    if (hostelChange) {
      tx.update(groupRef, { hostel: hostelChange.after });
    }

    /* Children inherit guardian's attendee type, assembly and region. */
    if (familyMoves) {
      const place = {
        attendeeType: String(merged.attendeeType ?? "member"),
        assembly: String(merged.assembly ?? ""),
        region: String(merged.region ?? ""),
      };
      tx.update(groupRef, place);
      for (const kid of kids) {
        tx.update(kid.ref, {
          ...place,
          updatedAt: FieldValue.serverTimestamp(),
          updatedBy: input.actor.email,
        });
      }
    }

    writeAuditInTx(tx, {
      adminEmail: input.actor.email,
      adminUid: input.actor.uid,
      action: "participant.edit",
      targetType: "participant",
      targetId: String(p.participantId),
      summary: `Edited ${changed.map((k) => LABELS[k] ?? k).join(", ")}`,
      reason: input.reason ?? null,
      before: hostelChange ? { ...before, hostel: hostelChange.before } : before,
      after: {
        ...after,
        ...(hostelChange ? { hostel: hostelChange.after } : {}),
        ...(familyMoves ? { childrenUpdated: kids.length } : {}),
      },
    });

    return { changed };
  });
        }
