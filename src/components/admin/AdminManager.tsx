"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AdminRow, AdminStatus } from "@/lib/admin-auth";
import { ConfirmDialog } from "./ConfirmDialog";

type Action = "suspend" | "reactivate" | "revoke" | "reapprove";
type Pending = { email: string; action: Action } | null;

const STATUS_LABEL: Record<AdminStatus, string> = {
  invited: "Invited",
  active: "Active",
  suspended: "Suspended",
  revoked: "Revoked",
};

const ACTION_TEXT: Record<
  Action,
  { button: string; title: string; confirm: string; danger: boolean }
> = {
  suspend: {
    button: "Suspend",
    title: "Suspend access?",
    confirm: "Yes, suspend",
    danger: true,
  },
  reactivate: {
    button: "Reactivate",
    title: "Reactivate access?",
    confirm: "Yes, reactivate",
    danger: false,
  },
  revoke: {
    button: "Revoke",
    title: "Revoke access?",
    confirm: "Yes, revoke",
    danger: true,
  },
  reapprove: {
    button: "Approve again",
    title: "Approve again?",
    confirm: "Yes, approve",
    danger: false,
  },
};

function actionsFor(status: AdminStatus): Action[] {
  if (status === "invited" || status === "active") return ["suspend", "revoke"];
  if (status === "suspended") return ["reactivate", "revoke"];
  return ["reapprove"];
}

function formatDate(iso: string | null, empty = "never"): string {
  if (!iso) return empty;
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? empty
    : date.toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

function detailLine(row: AdminRow): string {
  if (row.isOwner) return "Main account, set in the project settings";
  const parts = [`Approved by ${row.addedBy ?? "unknown"}`];
  if (row.status === "suspended" || row.status === "revoked") {
    parts.push(
      `${STATUS_LABEL[row.status]} by ${row.statusChangedBy ?? "unknown"} on ${formatDate(
        row.statusChangedAt,
        "an unknown date"
      )}`
    );
  } else {
    parts.push(`Last sign-in: ${formatDate(row.lastSignInAt)}`);
  }
  return parts.join(" · ");
}

export function AdminManager({ rows }: { rows: AdminRow[] }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);

  async function send(
    method: "POST" | "PATCH",
    body: Record<string, string>
  ): Promise<boolean> {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/admins", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;
      if (response.ok && data?.ok) {
        router.refresh();
        return true;
      }
      setError(data?.error ?? "Something went wrong. Please try again.");
      return false;
    } catch {
      setError("Network problem. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addAdmin(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Enter the email address to approve.");
      return;
    }
    if (await send("POST", { email: trimmed })) {
      setNotice(`${trimmed.toLowerCase()} is approved and can now ask for a sign-in link.`);
      setEmail("");
    }
  }

  async function confirmChange() {
    if (!pending) return;
    const target = pending;
    const done = await send("PATCH", {
      email: target.email,
      action: target.action,
    });
    setPending(null);
    if (done) setNotice(`Done: ${ACTION_TEXT[target.action].button} for ${target.email}.`);
  }

  const dialog = pending ? ACTION_TEXT[pending.action] : null;
  const dialogMessage = !pending
    ? ""
    : pending.action === "suspend"
      ? `Suspend ${pending.email}? They will be signed out straight away and cannot sign in until you reactivate them.`
      : pending.action === "revoke"
        ? `Revoke admin access for ${pending.email}? They will be signed out straight away.`
        : pending.action === "reactivate"
          ? `Give ${pending.email} access again?`
          : `Approve ${pending.email} again as an admin?`;

  return (
    <>
      <section className="ad-panel">
        <h2>Approve a new admin</h2>
        <p className="ad-sub">
          Enter the email address of the staff member or pastor. They sign in
          with a link sent to that email. Only approved emails can sign in.
        </p>
        <form className="ad-add" onSubmit={addAdmin} noValidate>
          <label
            htmlFor="admin-email"
            style={{ position: "absolute", left: "-9999px" }}
          >
            Email address
          </label>
          <input
            id="admin-email"
            type="email"
            inputMode="email"
            autoComplete="off"
            placeholder="name@example.com"
            className="ad-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit" className="ad-btn" disabled={busy}>
            {busy ? "Saving…" : "Approve"}
          </button>
        </form>
        {error && (
          <p role="alert" className="ad-error">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="ad-ok">
            {notice}
          </p>
        )}
      </section>

      <section className="ad-panel">
        <h2>Who has access</h2>
        <div>
          {rows.map((row) => (
            <div key={row.email} className="ad-row">
              <div className="ad-row-main">
                <strong>
                  {row.email}
                  {row.isOwner ? (
                    <span className="ad-badge ad-badge--owner">Owner</span>
                  ) : (
                    <span className={`ad-badge ad-badge--${row.status}`}>
                      {STATUS_LABEL[row.status]}
                    </span>
                  )}
                </strong>
                <small>{detailLine(row)}</small>
              </div>
              {!row.isOwner &&
                actionsFor(row.status).map((action) => (
                  <button
                    key={action}
                    type="button"
                    className="ad-btn ad-btn--outline"
                    disabled={busy}
                    onClick={() => setPending({ email: row.email, action })}
                  >
                    {ACTION_TEXT[action].button}
                  </button>
                ))}
            </div>
          ))}
          {rows.length === 0 && <p className="ad-empty">No admins yet.</p>}
        </div>
      </section>

      <ConfirmDialog
        open={pending !== null}
        title={dialog?.title ?? ""}
        message={dialogMessage}
        confirmLabel={dialog?.confirm ?? "Confirm"}
        danger={dialog?.danger ?? false}
        busy={busy}
        onConfirm={confirmChange}
        onCancel={() => setPending(null)}
      />
    </>
  );
}
