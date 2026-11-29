"use client";

import { useEffect, useState } from "react";

export const ADMIN_EMAIL_KEY = "lcdai_admin_email";
const RESEND_SECONDS = 30;

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [error, setError] = useState<string | null>(null);

  /* Counts down before the person may ask for another link. */
  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait(wait - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  async function requestLink(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Enter your email address.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/request-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (response.ok && data?.ok) {
        try {
          localStorage.setItem(ADMIN_EMAIL_KEY, trimmed.toLowerCase());
        } catch {
          // Optional: the finish page will ask for the email instead.
        }
        setSent(true);
        setWait(RESEND_SECONDS);
        return;
      }
      setError(data?.error ?? "Something went wrong. Please try again.");
    } catch {
      setError("Network problem. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={requestLink} noValidate className="ad-login-form">
      <label htmlFor="login-email" className="ad-login-label">
        Email address
      </label>
      <input
        id="login-email"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="name@example.com"
        className="ad-input"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        disabled={busy}
      />
      <button
        type="submit"
        className="ad-btn"
        disabled={busy || (sent && wait > 0)}
      >
        {busy
          ? "Sending…"
          : sent
            ? wait > 0
              ? `Send again in ${wait}s`
              : "Send the link again"
            : "Send me a sign-in link"}
      </button>

      {error && (
        <p role="alert" className="ad-error">
          {error}
        </p>
      )}
      {sent && (
        <p role="status" className="ad-ok">
          If this email is approved, a sign-in link is on its way. Check your
          inbox and your spam folder. The link works once and expires soon.
        </p>
      )}
    </form>
  );
}
