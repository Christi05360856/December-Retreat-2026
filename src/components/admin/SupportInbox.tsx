"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  statusLabel,
  type SupportTicket,
  type TicketStatus,
} from "@/lib/support-types";

function formatTime(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

const STATUS_FILTERS: { value: TicketStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "new", label: "New" },
  { value: "open", label: "Open" },
  { value: "awaiting_participant", label: "Awaiting" },
  { value: "closed", label: "Closed" },
];

export function SupportInbox() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [status, setStatus] = useState<TicketStatus | "all">("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (status !== "all") params.set("status", status);
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/admin/support?${params.toString()}`);
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || "Could not load tickets.");
        setTickets([]);
      } else {
        setTickets(data.tickets ?? []);
      }
    } catch {
      setError("Could not load tickets.");
    } finally {
      setLoading(false);
    }
  }, [status, query]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <div className="ad-toolbar" style={{ flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              className={
                status === f.value ? "ad-btn ad-btn--outline" : "ad-btn ad-btn--ghost"
              }
              onClick={() => setStatus(f.value)}
              style={{ minHeight: 36, padding: "6px 14px", fontSize: 13 }}
            >
              {f.label}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          style={{ display: "flex", gap: 8, flex: 1, minWidth: 200 }}
        >
          <input
            className="ad-input"
            placeholder="Search ticket ID, email or phone"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ flex: 1 }}
          />
          <button type="submit" className="ad-btn" style={{ minHeight: 44 }}>
            Search
          </button>
        </form>
      </div>

      {error && (
        <p role="alert" style={{ color: "#8c1224", fontWeight: 600 }}>
          {error}
        </p>
      )}

      {loading ? (
        <p className="ad-sub">Loading tickets…</p>
      ) : tickets.length === 0 ? (
        <p className="ad-sub">No support tickets found.</p>
      ) : (
        <div className="ad-table-wrap" style={{ marginTop: 16 }}>
          <table className="ad-table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Status</th>
                <th>Contact</th>
                <th>Last message</th>
                <th>Expires</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.ticketId}>
                  <td>
                    <Link href={`/admin/support/${t.ticketId}`}>
                      {t.ticketId}
                    </Link>
                  </td>
                  <td>
                    <span
                      className={
                        t.status === "closed"
                          ? "ad-badge ad-badge--revoked"
                          : t.status === "new"
                            ? "ad-badge ad-badge--invited"
                            : "ad-badge ad-badge--active"
                      }
                    >
                      {statusLabel(t.status)}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontSize: 13 }}>
                      {t.email || "—"}
                      <br />
                      <span style={{ color: "#6b5a5e" }}>{t.phone || "—"}</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: 13, maxWidth: 220 }}>
                      <span style={{ color: "#6b5a5e" }}>
                        {formatTime(t.lastMessageAt)}
                      </span>
                      <br />
                      <span
                        style={{
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {t.lastMessagePreview || "—"}
                      </span>
                    </div>
                  </td>
                  <td style={{ fontSize: 13 }}>{formatTime(t.expiresAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
