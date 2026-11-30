import { FieldValue } from "firebase-admin/firestore";
import { writeAuditInTx } from "@/lib/audit";
import { getDb } from "@/lib/firebase-admin";

export class StatusError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "StatusError";
  }
}

export type StatusAction = "revoke" | "restore";

export interface StatusActor {
  uid: string;
  email: string;
}

export interface StatusResult {
  scope: "family" | "individual";
  affected: number;
}

/*
  Revoke / restore rules (nothing is ever deleted, IDs are never reused,
  and duplicate locks stay in place so nobody can register twice):

  - Revoking an ADULT revokes the whole registration: the group, the adult and
    every child that is still active. Those children are marked
    revokedVia = "family".
  - Revoking a CHILD revokes only that child. The family stays active.
  - Restoring an ADULT restores the group, the adult and only the children that
    were revoked together with the family. A child revoked on their own stays
    revoked until restored on their own.
  - Restoring a CHILD is only allowed while the guardian is active.

  The change and its audit entry are saved in one transaction.
*/
export async function changeRegistrationStatus(input: {
  id: string;
  action: StatusAction;
  actor: StatusActor;
  reason?: string;
}): Promise<StatusResult> {
  const db = getDb();
  const ref = db.collection("participants").doc(input.id);

  return db.runTransaction(async (tx) => {
    /* ---- All reads first ---- */
    const snap = await tx.get(ref);
    const p = snap.data();
    if (!snap.exists || !p) throw new StatusError(404, "Participant not found.");

    const isAdult = p.type !== "child";
    const groupRef = db.collection("groups").doc(String(p.groupId));
    const groupSnap = await tx.get(groupRef);
    const group = groupSnap.data();
    if (!groupSnap.exists || !group) {
      throw new StatusError(404, "This registration group was not found.");
    }

    const familySnap = isAdult
      ? await tx.get(
          db.collection("participants").where("groupId", "==", p.groupId)
        )
      : null;
    const guardianSnap =
      !isAdult && p.guardianRef
        ? await tx.get(db.collection("participants").doc(String(p.guardianRef)))
        : null;

    /* ---- Checks ---- */
    if (input.action === "revoke") {
      if (p.status === "revoked") {
        throw new StatusError(409, "This registration is already revoked.");
      }
      if (group.status === "revoked") {
        throw new StatusError(409, "This family registration is already revoked.");
      }
    } else {
      if (p.status !== "revoked") {
        throw new StatusError(409, "This registration is not revoked.");
      }
      if (!isAdult) {
        const guardian = guardianSnap?.data();
        if (group.status === "revoked" || guardian?.status === "revoked") {
          throw new StatusError(
            409,
            "Restore the guardian's registration first. That will bring back the children who were revoked with the family."
          );
        }
      }
    }

    /* ---- Work out who is affected ---- */
    const revoking = input.action === "revoke";
    const stamp = {
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: input.actor.email,
    };
    const revokedFields = (via: "direct" | "family") => ({
      status: "revoked",
      revokedAt: FieldValue.serverTimestamp(),
      revokedBy: input.actor.email,
      revokedReason: input.reason ?? null,
      revokedVia: via,
      ...stamp,
    });
    const restoredFields = {
      status: "active",
      revokedAt: null,
      revokedBy: null,
      revokedReason: null,
      revokedVia: null,
      ...stamp,
    };

    let affected = 1;

    if (!isAdult) {
      tx.update(ref, revoking ? revokedFields("direct") : restoredFields);
    } else {
      const others = (familySnap?.docs ?? []).filter((d) => d.id !== input.id);

      tx.update(ref, revoking ? revokedFields("direct") : restoredFields);

      for (const other of others) {
        const o = other.data();
        if (revoking && o.status !== "revoked") {
          tx.update(other.ref, revokedFields("family"));
          affected += 1;
        } else if (!revoking && o.status === "revoked" && o.revokedVia === "family") {
          tx.update(other.ref, restoredFields);
          affected += 1;
        }
      }

      tx.update(
        groupRef,
        revoking
          ? {
              status: "revoked",
              revokedAt: FieldValue.serverTimestamp(),
              revokedBy: input.actor.email,
              revokedReason: input.reason ?? null,
            }
          : {
              status: "active",
              revokedAt: null,
              revokedBy: null,
              revokedReason: null,
            }
      );
    }

    const scope: StatusResult["scope"] = isAdult ? "family" : "individual";

    writeAuditInTx(tx, {
      adminEmail: input.actor.email,
      adminUid: input.actor.uid,
      action: revoking ? "participant.revoke" : "participant.restore",
      targetType: "participant",
      targetId: String(p.participantId),
      summary: `${revoking ? "Revoked" : "Restored"} ${
        isAdult ? "whole registration" : "one child"
      } (${affected} ${affected === 1 ? "person" : "people"})`,
      reason: input.reason ?? null,
      before: { status: revoking ? "active" : "revoked" },
      after: { status: revoking ? "revoked" : "active", scope, affected },
    });

    return { scope, affected };
  });
}
