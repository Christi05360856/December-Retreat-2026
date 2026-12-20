"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Mode = "id" | "name";

export function FindCardForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("id");
  const [cardNumber, setCardNumber] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/card/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "id" ? { mode, cardNumber } : { mode, name, phone }
        ),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        groupId?: string;
        error?: string;
      } | null;
      if (response.ok && data?.ok && data.groupId) {
        router.push(`/gift/${data.groupId}`);
        return;
      }
      setError(data?.error ?? "Something went wrong. Please try again.");
    } catch {
      setError("Network problem. Please check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <div className="fc-box">
      <div className="fc-tabs" role="tablist" aria-label="Find my card by">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "id"}
          className="fc-tab"
          onClick={() => {
            setMode("id");
            setError(null);
          }}
        >
          Card number
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "name"}
          className="fc-tab"
          onClick={() => {
            setMode("name");
            setError(null);
          }}
        >
          Name and phone
        </button>
      </div>

      <form onSubmit={submit} className="fc-form" noValidate>
        {mode === "id" ? (
          <div className="fc-field">
            <label htmlFor="fc-card">Registration or family number</label>
            <input
              id="fc-card"
              className="fc-input"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              placeholder="e.g. OKAFOR_014"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              required
            />
            <p className="fc-hint">Printed under your name on your card. Families can use the family number, e.g. OKAFOR_FAM-07.</p>
          </div>
        ) : (
          <>
            <div className="fc-field">
              <label htmlFor="fc-name">Your full name</label>
              <input
                id="fc-name"
                className="fc-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="First and last name"
                autoComplete="name"
                required
              />
              <p className="fc-hint">
                The name of the parent / guardian who registered.
              </p>
            </div>
            <div className="fc-field">
              <label htmlFor="fc-phone">Phone number used to register</label>
              <input
                id="fc-phone"
                className="fc-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08012345678"
                inputMode="tel"
                autoComplete="tel"
                required
              />
            </div>
          </>
        )}

        {error && (
          <p role="alert" className="fc-error">
            {error}
          </p>
        )}

        <button type="submit" className="hm-btn hm-btn--gold hm-btn--lg fc-submit" disabled={busy}>
          {busy ? "Searching…" : "Find my card"}
        </button>
      </form>
    </div>
  );
}
