"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Profile } from "@/lib/admin-participants";
import { formatName } from "@/lib/names";
import { ConfirmDialog } from "./ConfirmDialog";

export function RegistrationStatus({ profile: p }: { profile: Profile }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const isChild = p.type === "child";
  const revoked = p.status === "revoked";
  const name = formatName(`${p.firstName} ${p.lastName}`);
  const activeKids = p.children.filter((c) => c.status !== "revoked").length;

  /* A revoked child of a revoked family is restored through the guardian. */
  const blocked = revoked && isChild && p.groupStatus === "revoked";

  const action = revoked ? "restore" : "revoke";

  function review() {
    setError(null);
    if (action === "revoke" && reason.trim().length < 3) {
      setError("Please give a reason (at least 3 characters).");
      return;
    }
    setConfirming(true);
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/participants/${p.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason: reason.trim() || undefined }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        affected?: number;
      } | null;

      if (response.ok && data?.ok) {
        setDone(
          action === "revoke"
            ? "Registration revoked."
            : "Registration restored."
        );
        setReason("");
        setConfirming(false);
        router.refresh();
        return;
      }
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setConfirming(false);
      setError(data?.error ?? "We could not save the change.");
    } catch {
      setConfirming(false);
      setError("Network problem. Nothing was changed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const revokeMessage = isChild
    ? `${name} (${p.participantId}) will be revoked. Only this child is affected. The family and the other children stay registered. Nothing is deleted, and this can be restored later.`
    : `${name} (${p.participantId}) and ${
        activeKids === 0
          ? "their registration"
          : `${activeKids} ${activeKids === 1 ? "child" : "children"}`
      } will be revoked together. The registration card stops working and they no longer count in the totals. Nothing is deleted, the IDs are never reused, and this can be restored later.`;

  const restoreMessage = isChild
    ? `${name} (${p.participantId}) will be active again and will count in the totals.`
    : `${name} (${p.participantId}) will be active again, together with any children who were revoked with the family. A child who was revoked on their own stays revoked.`;

  return (
    <section className="ad-panel">
      <h2>Registration status</h2>
      {done && (
        <p className="ad-ok" role="status">
          {done}
        </p>
      )}

      {blocked ? (
        <p className="ad-muted">
          This child was revoked with the family. Restore the guardian&apos;s
          registration to bring them back.
        </p>
      ) : (
        <>
          <p className="ad-muted">
            {revoked
              ? "This registration is revoked. Restoring it makes it active again."
              : isChild
                ? "Revoking removes only this child from the active registrations."
                : "Revoking removes this guardian and all active children from the active registrations."}
          </p>
          <div className="ad-field">
            <label htmlFor="s-reason">
              {revoked ? "Reason for restoring (optional)" : "Reason for revoking"}
            </label>
            <input
              id="s-reason"
              className="ad-input"
              value={reason}
              maxLength={200}
              onChange={(e) => setReason(e.target.value)}
              autoComplete="off"
            />
          </div>
          {error && (
            <p role="alert" className="ad-error">
              {error}
            </p>
          )}
          <p>
            <button
              type="button"
              className={`ad-btn ${revoked ? "" : "ad-btn--danger"}`}
              onClick={review}
            >
              {revoked ? "Restore registration" : "Revoke registration"}
            </button>
          </p>
        </>
      )}

      <ConfirmDialog
        open={confirming}
        busy={busy}
        title={revoked ? "Restore this registration?" : "Revoke this registration?"}
        message={revoked ? restoreMessage : revokeMessage}
        confirmLabel={revoked ? "Yes, restore" : "Yes, revoke"}
        danger={!revoked}
        onConfirm={submit}
        onCancel={() => setConfirming(false)}
      />
    </section>
  );
}
