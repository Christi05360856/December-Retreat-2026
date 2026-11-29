"use client";

import { isSignInWithEmailLink, signInWithEmailLink, signOut } from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getClientAuth } from "@/lib/firebase-client";
import { ADMIN_EMAIL_KEY } from "./LoginForm";

type Phase = "checking" | "needEmail" | "working" | "invalid";

const FAILED =
  "This link is invalid or has expired. Please go back and request a new one.";

export function FinishSignIn() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("checking");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  async function complete(address: string) {
    setPhase("working");
    setError(null);
    const auth = getClientAuth();

    try {
      const result = await signInWithEmailLink(
        auth,
        address.trim().toLowerCase(),
        window.location.href
      );
      const idToken = await result.user.getIdToken();

      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      await signOut(auth).catch(() => undefined);

      if (response.ok && data?.ok) {
        try {
          localStorage.removeItem(ADMIN_EMAIL_KEY);
        } catch {
          // Ignore.
        }
        router.replace("/admin");
        router.refresh();
        return;
      }
      setError(data?.error ?? FAILED);
      setPhase("invalid");
    } catch {
      setError(FAILED);
      setPhase("invalid");
    }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const auth = getClientAuth();
    if (!isSignInWithEmailLink(auth, window.location.href)) {
      setError(FAILED);
      setPhase("invalid");
      return;
    }

    let saved: string | null = null;
    try {
      saved = localStorage.getItem(ADMIN_EMAIL_KEY);
    } catch {
      // Ignore: we will ask for the email.
    }
    if (saved) void complete(saved);
    else setPhase("needEmail");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === "checking" || phase === "working") {
    return (
      <p role="status" className="ad-login-text">
        Signing you in…
      </p>
    );
  }

  if (phase === "needEmail") {
    return (
      <form
        noValidate
        className="ad-login-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (email.trim()) void complete(email);
          else setError("Enter your email address.");
        }}
      >
        <p className="ad-login-text">
          For your safety, please type the email address this link was sent to.
        </p>
        <label htmlFor="finish-email" className="ad-login-label">
          Email address
        </label>
        <input
          id="finish-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          className="ad-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" className="ad-btn">
          Continue
        </button>
        {error && (
          <p role="alert" className="ad-error">
            {error}
          </p>
        )}
      </form>
    );
  }

  return (
    <div>
      <p role="alert" className="ad-error">
        {error ?? FAILED}
      </p>
      <p>
        <Link href="/admin/login" className="ad-login-back">
          Request a new sign-in link
        </Link>
      </p>
    </div>
  );
}
