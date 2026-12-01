"use client";

import { signInWithCustomToken, signOut } from "firebase/auth";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getClientAuth } from "@/lib/firebase-client";

export const ADMIN_EMAIL_KEY = "lcdai_admin_email";
const RESEND_SECONDS = 30;

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait(wait - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  async function completeTrustedSession(customToken: string) {
    const auth = getClientAuth();
    const result = await signInWithCustomToken(auth, customToken);
    const idToken = await result.user.getIdToken();

    const response = await fetch("/api/admin/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken, viaTrustedDevice: true }),
    });
    const data = (await response.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
    } | null;

    await signOut(auth).catch(() => undefined);

    if (response.ok && data?.ok) {
      router.replace("/admin");
      router.refresh();
      return true;
    }
    setError(data?.error ?? "Sign-in failed. Please try again.");
    return false;
  }

  async function requestEmailLink(trimmed: string) {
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
        // Optional
      }
      setSent(true);
      setWait(RESEND_SECONDS);
      setStatus(
        "If this email is approved, a sign-in link is on its way. Check your inbox and spam folder."
      );
      return;
    }
    setError(data?.error ?? "Something went wrong. Please try again.");
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Enter your email address.");
      return;
    }

    setBusy(true);
    setError(null);
    setStatus(null);

    try {
      const trustedRes = await fetch("/api/admin/trusted-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      const trusted = (await trustedRes.json().catch(() => null)) as {
        ok?: boolean;
        needsEmail?: boolean;
        customToken?: string;
        error?: string;
      } | null;

      if (
        trustedRes.ok &&
        trusted?.ok &&
        trusted.needsEmail === false &&
        typeof trusted.customToken === "string"
      ) {
        setStatus("Recognised device — signing you in…");
        const ok = await completeTrustedSession(trusted.customToken);
        if (ok) return;
      }

      await requestEmailLink(trimmed);
    } catch {
      setError("Network problem. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="ad-login-form">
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
          ? "Please wait…"
          : sent
            ? wait > 0
              ? `Send again in ${wait}s`
              : "Send the link again"
            : "Continue"}
      </button>

      {error && (
        <p role="alert" className="ad-error">
          {error}
        </p>
      )}
      {status && (
        <p role="status" className="ad-ok">
          {status}
        </p>
      )}
    </form>
  );
}
