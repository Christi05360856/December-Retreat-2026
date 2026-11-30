"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  SUPPORT_SESSION_STORAGE_KEY,
  type SupportMessage,
  type SupportTicket,
} from "@/lib/support-types";

type Phase = "loading" | "start" | "chat" | "closed";

function loadSession(): { sessionToken: string; ticketId: string } {
  if (typeof window === "undefined") return { sessionToken: "", ticketId: "" };
  try {
    const raw = localStorage.getItem(SUPPORT_SESSION_STORAGE_KEY);
    if (!raw) return { sessionToken: "", ticketId: "" };
    const parsed = JSON.parse(raw) as { sessionToken?: string; ticketId?: string };
    return {
      sessionToken: typeof parsed.sessionToken === "string" ? parsed.sessionToken : "",
      ticketId: typeof parsed.ticketId === "string" ? parsed.ticketId : "",
    };
  } catch {
    return { sessionToken: "", ticketId: "" };
  }
}

function saveSession(sessionToken: string, ticketId: string) {
  localStorage.setItem(
    SUPPORT_SESSION_STORAGE_KEY,
    JSON.stringify({ sessionToken, ticketId })
  );
}

function clearSession() {
  localStorage.removeItem(SUPPORT_SESSION_STORAGE_KEY);
}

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

export function SupportChat() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [sessionToken, setSessionToken] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Resume session on mount
  useEffect(() => {
    let cancelled = false;

    async function resume() {
      const stored = loadSession();
      if (!stored.sessionToken) {
        if (!cancelled) setPhase("start");
        return;
      }

      try {
        const res = await fetch("/api/support/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionToken: stored.sessionToken,
            ticketId: stored.ticketId,
          }),
        });
        const data = await res.json();
        if (cancelled) return;

        if (data.ok && data.ticket) {
          setSessionToken(stored.sessionToken);
          setTicket(data.ticket);
          setMessages(data.messages ?? []);
          saveSession(stored.sessionToken, data.ticket.ticketId);
          setPhase(data.ticket.status === "closed" ? "closed" : "chat");
        } else {
          clearSession();
          setPhase("start");
        }
      } catch {
        if (!cancelled) setPhase("start");
      }
    }

    resume();
    return () => {
      cancelled = true;
    };
  }, []);

  // Poll for new messages while chat is open
  useEffect(() => {
    if (phase !== "chat" || !ticket || !sessionToken) return;

    async function poll() {
      try {
        const res = await fetch(
          `/api/support/tickets/${ticket!.ticketId}/messages?sessionToken=${encodeURIComponent(sessionToken)}`
        );
        const data = await res.json();
        if (data.ok) {
          setTicket(data.ticket);
          setMessages(data.messages ?? []);
          if (data.ticket.status === "closed") {
            setPhase("closed");
          }
        }
      } catch {
        /* ignore transient poll errors */
      }
    }

    pollRef.current = setInterval(poll, 8000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [phase, ticket, sessionToken]);

  async function startConversation(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const stored = loadSession();
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          phone,
          message: draft.trim() || undefined,
          sessionToken: stored.sessionToken || undefined,
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || "Could not start the conversation.");
        setBusy(false);
        return;
      }

      setSessionToken(data.sessionToken);
      setTicket(data.ticket);
      saveSession(data.sessionToken, data.ticket.ticketId);
      setDraft("");

      // Load messages (may include first message)
      const msgRes = await fetch(
        `/api/support/tickets/${data.ticket.ticketId}/messages?sessionToken=${encodeURIComponent(data.sessionToken)}`
      );
      const msgData = await msgRes.json();
      if (msgData.ok) {
        setMessages(msgData.messages ?? []);
        setTicket(msgData.ticket);
      }

      setPhase(data.ticket.status === "closed" ? "closed" : "chat");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!ticket || !sessionToken || !draft.trim()) return;
    setError(null);
    setBusy(true);

    const text = draft.trim();
    setDraft("");

    try {
      const res = await fetch(
        `/api/support/tickets/${ticket.ticketId}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionToken, message: text }),
        }
      );
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || "Could not send message.");
        setDraft(text);
        if (res.status === 410) setPhase("closed");
        setBusy(false);
        return;
      }

      setTicket(data.ticket);
      setMessages((prev) => {
        if (prev.some((m) => m.id === data.message.id)) return prev;
        return [...prev, data.message];
      });
    } catch {
      setError("Could not send message. Please try again.");
      setDraft(text);
    } finally {
      setBusy(false);
    }
  }

  function startNew() {
    clearSession();
    setTicket(null);
    setMessages([]);
    setSessionToken("");
    setDraft("");
    setEmail("");
    setPhone("");
    setError(null);
    setPhase("start");
  }

  if (phase === "loading") {
    return (
      <div className="sp-shell">
        <p className="sp-muted">Loading…</p>
      </div>
    );
  }

  if (phase === "closed" && ticket) {
    return (
      <div className="sp-shell">
        <div className="sp-card">
          <p className="sp-ticket-id">Ticket {ticket.ticketId}</p>
          <h2 className="sp-title">Conversation closed</h2>
          <p className="sp-body">
            This conversation expired after 12 hours of inactivity, or was
            closed by an administrator. You can start a new conversation if you
            still need help.
          </p>
          <button type="button" className="sp-btn" onClick={startNew}>
            Start a new conversation
          </button>
        </div>
      </div>
    );
  }

  if (phase === "start") {
    return (
      <div className="sp-shell">
        <div className="sp-card">
          <h2 className="sp-title">Message the admin</h2>
          <p className="sp-body">
            Leave your email or phone number so we can follow up, then send your
            question. No account or verification is required.
          </p>

          <form onSubmit={startConversation} className="sp-form">
            <label className="sp-label" htmlFor="sp-email">
              Email address
            </label>
            <input
              id="sp-email"
              type="email"
              className="sp-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />

            <label className="sp-label" htmlFor="sp-phone">
              Phone number
            </label>
            <input
              id="sp-phone"
              type="tel"
              className="sp-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="08012345678"
              autoComplete="tel"
            />
            <p className="sp-hint">Provide at least one of the above.</p>

            <label className="sp-label" htmlFor="sp-message">
              Your message <span className="sp-optional">(optional)</span>
            </label>
            <textarea
              id="sp-message"
              className="sp-textarea"
              rows={4}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="How can we help?"
              maxLength={2000}
            />

            {error && (
              <p className="sp-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="sp-btn" disabled={busy}>
              {busy ? "Starting…" : "Start conversation"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Chat phase
  return (
    <div className="sp-shell">
      <div className="sp-chat">
        <header className="sp-chat-head">
          <div>
            <p className="sp-ticket-id">Ticket {ticket?.ticketId}</p>
            <p className="sp-status">
              {ticket?.status === "awaiting_participant"
                ? "Admin replied — waiting for you"
                : ticket?.status === "new"
                  ? "New — awaiting admin"
                  : "Open"}
            </p>
          </div>
        </header>

        <div className="sp-messages" aria-live="polite">
          {messages.length === 0 && (
            <p className="sp-muted">
              Send a message below. An administrator will reply here.
            </p>
          )}
          {messages.map((m) => (
            <div
              key={m.id}
              className={
                m.from === "participant" ? "sp-bubble sp-bubble--me" : "sp-bubble"
              }
            >
              <p className="sp-bubble-meta">
                {m.from === "participant" ? "You" : "Admin"}
                {m.createdAt ? ` · ${formatTime(m.createdAt)}` : ""}
              </p>
              <p className="sp-bubble-body">{m.body}</p>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={sendMessage} className="sp-compose">
          {error && (
            <p className="sp-error" role="alert">
              {error}
            </p>
          )}
          <textarea
            className="sp-textarea"
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type your message…"
            maxLength={2000}
            disabled={busy}
          />
          <button
            type="submit"
            className="sp-btn"
            disabled={busy || !draft.trim()}
          >
            {busy ? "Sending…" : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}
