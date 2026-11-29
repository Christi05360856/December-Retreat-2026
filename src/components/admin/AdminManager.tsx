"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AdminRow } from "@/lib/admin-auth";
import { ConfirmDialog } from "./ConfirmDialog";

type Pending = { email: string; status: "active" | "revoked" } | null;

function formatDate(iso: string | null): string {
  if (!iso) return "never";
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? "never"
    : date.toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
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
      setError("Enter the Google email address to approve.");
      return;
    }
    if (await send("POST", { email: trimmed })) {
      setNotice(`${trimmed.toLowerCase()} can now sign in.`);
      setEmail("");
    }
  }

  async function confirmChange() {
    if (!pending) return;
    const target = pending;
    const done = await send("PATCH", {
      email: target.email,
      status: target.status,
    });
    setPending(null);
    if (done) {
      setNotice(
        target.status === "revoked"
          ? `${target.email} no longer has access.`
          : `${target.email} has access again.`
      );
    }
  }

  return (
    <>
      <section className="ad-panel">
        <h2>Approve a new admin</h2>
        <p className="ad-sub">
          Enter the Google email address of the staff member or pastor. Only
          approved emails can sign in.
        </p>
        <form className="ad-add" onSubmit={addAdmin} noValidate>
          <label
            htmlFor="admin-email"
            style={{ position: "absolute", left: "-9999px" }}
          >
            Google email address
          </label>
          <input
            id="admin-email"
            type="email"
            inputMode="email"
            autoComplete="off"
            placeholder="name@gmail.com"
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
                    <span
                      className={`ad-badge ad-badge--${
                        row.status === "active" ? "active" : "revoked"
                      }`}
                    >
                      {row.status === "active" ? "Active" : "Revoked"}
                    </span>
                  )}
                </strong>
                <small>
                  {row.isOwner
                    ? "Main account, set in the project settings"
                    : `Added by ${row.addedBy ?? "unknown"} · Last sign-in: ${formatDate(
                        row.lastSignInAt
                      )}`}
                </small>
              </div>
              {!row.isOwner && (
                <button
                  type="button"
                  className="ad-btn ad-btn--outline"
                  disabled={busy}
                  onClick={() =>
                    setPending({
                      email: row.email,
                      status: row.status === "active" ? "revoked" : "active",
                    })
                  }
                >
                  {row.status === "active" ? "Revoke access" : "Restore access"}
                </button>
              )}
            </div>
          ))}
          {rows.length === 0 && <p className="ad-empty">No admins yet.</p>}
        </div>
      </section>

      <ConfirmDialog
        open={pending !== null}
        title={
          pending?.status === "revoked" ? "Revoke access?" : "Restore access?"
        }
        message={
          pending?.status === "revoked"
            ? `Are you sure you want to revoke admin access for ${pending.email}? They will be signed out of the admin area straight away.`
            : `Restore admin access for ${pending?.email ?? ""}?`
        }
        confirmLabel={
          pending?.status === "revoked" ? "Yes, revoke" : "Yes, restore"
        }
        danger={pending?.status === "revoked"}
        busy={busy}
        onConfirm={confirmChange}
        onCancel={() => setPending(null)}
      />
    </>
  );
}
