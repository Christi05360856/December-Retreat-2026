"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  statusLabel,
  type SupportMessage,
  type SupportTicket,
} from "@/lib/support-types";

function formatTime(iso: string | null): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function SupportTicketView({ ticketId }: { ticketId: string }) {
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(`/api/admin/support/${ticketId}`);
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || "Ticket not found.");
        setTicket(null);
        setMessages([]);
      } else {
        setTicket(data.ticket);
        setMessages(data.messages ?? []);
      }
    } catch {
      setError("Could not load ticket.");
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, [load]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || !ticket || ticket.status === "closed") return;
    setBusy(true);
    setError(null);
    const text = draft.trim();
    setDraft("");

    try {
      const res = await fetch(`/api/admin/support/${ticketId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || "Could not send reply.");
        setDraft(text);
      } else {
        setTicket(data.ticket);
        setMessages((prev) => {
          if (prev.some((m) => m.id === data.message.id)) return prev;
          return [...prev, data.message];
        });
      }
    } catch {
      setError("Could not send reply.");
      setDraft(text);
    } finally {
      setBusy(false);
    }
  }

  async function closeTicket() {
    if (!ticket || ticket.status === "closed") return;
    if (!confirm("Close this ticket?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/support/${ticketId}/close`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const data = await res.json();
      if (data.ok) setTicket(data.ticket);
      else setError(data.error || "Could not close ticket.");
    } catch {
      setError("Could not close ticket.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="ad-sub">Loading ticket…</p>;
  }

  if (!ticket) {
    return (
      <div>
        <p role="alert" style={{ color: "#8c1224", fontWeight: 600 }}>
          {error || "Ticket not found."}
        </p>
        <Link href="/admin/support" className="ad-btn ad-btn--ghost">
          ← Back to inbox
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div style={{ flex: 1, minWidth: 200 }}>
          <Link
            href="/admin/support"
            style={{ fontSize: 13, color: "#8c1224", fontWeight: 600 }}
          >
            ← Support inbox
          </Link>
          <h1 className="ad-h1" style={{ marginTop: 8 }}>
            {ticket.ticketId}
          </h1>
          <p className="ad-sub">
            <span
              className={
                ticket.status === "closed"
                  ? "ad-badge ad-badge--revoked"
                  : "ad-badge ad-badge--active"
              }
            >
              {statusLabel(ticket.status)}
            </span>
            {" · "}
            Last message {formatTime(ticket.lastMessageAt) || "—"}
            {" · "}
            Expires {formatTime(ticket.expiresAt) || "—"}
          </p>
          <p className="ad-sub" style={{ marginTop: 4 }}>
            {ticket.email || "No email"} · {ticket.phone || "No phone"}
          </p>
        </div>
        {ticket.status !== "closed" && (
          <button
            type="button"
            className="ad-btn ad-btn--danger"
            onClick={closeTicket}
            disabled={busy}
          >
            Close ticket
          </button>
        )}
      </div>

      {error && (
        <p role="alert" style={{ color: "#8c1224", fontWeight: 600 }}>
          {error}
        </p>
      )}

      <div
        style={{
          background: "#fff",
          border: "1px solid rgba(42,26,26,0.12)",
          borderRadius: 12,
          padding: 16,
          maxHeight: 420,
          overflowY: "auto",
          marginBottom: 16,
        }}
      >
        {messages.length === 0 && (
          <p className="ad-sub">No messages yet.</p>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            style={{
              marginBottom: 12,
              padding: "10px 12px",
              borderRadius: 10,
              background:
                m.from === "admin" ? "#fff6e3" : "#f5f0e8",
              border:
                m.from === "admin"
                  ? "1px solid rgba(233,169,18,0.35)"
                  : "1px solid rgba(42,26,26,0.08)",
              maxWidth: "90%",
              marginLeft: m.from === "admin" ? "auto" : 0,
            }}
          >
            <p
              style={{
                margin: "0 0 4px",
                fontSize: 12,
                fontWeight: 600,
                color: "#6b5a5e",
              }}
            >
              {m.from === "admin"
                ? `Admin${m.adminEmail ? ` (${m.adminEmail})` : ""}`
                : "Participant"}
              {m.createdAt ? ` · ${formatTime(m.createdAt)}` : ""}
            </p>
            <p
              style={{
                margin: 0,
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                fontSize: 15,
                lineHeight: 1.45,
              }}
            >
              {m.body}
            </p>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {ticket.status !== "closed" ? (
        <form onSubmit={sendReply} style={{ display: "grid", gap: 8 }}>
          <textarea
            className="ad-input"
            rows={3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Reply to participant…"
            maxLength={2000}
            disabled={busy}
            style={{ minHeight: 88, resize: "vertical" }}
          />
          <button
            type="submit"
            className="ad-btn"
            disabled={busy || !draft.trim()}
            style={{ justifySelf: "start" }}
          >
            {busy ? "Sending…" : "Send reply"}
          </button>
        </form>
      ) : (
        <p className="ad-sub">This ticket is closed.</p>
      )}
    </div>
  );
}
