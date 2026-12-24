"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { CheckInPerson, CheckInResult } from "@/lib/check-in-types";
import { formatDateTime } from "@/lib/admin-format";
import { formatName } from "@/lib/validation";

type ApiOk = { ok: true } & CheckInResult;
type ApiErr = { ok: false; error?: string };

function displayName(p: CheckInPerson) {
  return formatName(`${p.firstName} ${p.lastName}`);
}

function StatusChip({ person }: { person: CheckInPerson }) {
  if (person.status === "revoked") {
    return <span className="ad-badge ad-badge--revoked">Revoked</span>;
  }
  if (person.checkedIn) {
    return <span className="ad-badge ad-badge--active">Checked in</span>;
  }
  return <span className="ad-badge ad-badge--pending">Not checked in</span>;
}

function PersonCard({
  person,
  highlight,
}: {
  person: CheckInPerson;
  highlight?: boolean;
}) {
  return (
    <div className={`ci-person${highlight ? " ci-person--main" : ""}`}>
      <div className="ci-person-head">
        <strong>{displayName(person)}</strong>
        <StatusChip person={person} />
      </div>
      <p className="ci-person-id">{person.participantId}</p>
      <dl className="ci-meta">
        <div>
          <dt>Type</dt>
          <dd>{person.type === "child" ? "Child" : "Adult / guardian"}</dd>
        </div>
        <div>
          <dt>Assembly</dt>
          <dd>
            {person.assembly || "—"}
            {person.region ? ` · ${person.region}` : ""}
          </dd>
        </div>
        {person.hostel && (
          <div>
            <dt>Hostel</dt>
            <dd>{person.hostel}</dd>
          </div>
        )}
        {person.checkedIn && person.checkedInAt && (
          <div>
            <dt>Checked in</dt>
            <dd>
              {formatDateTime(person.checkedInAt)}
              {person.checkedInBy ? ` · ${person.checkedInBy}` : ""}
            </dd>
          </div>
        )}
      </dl>
      <p className="ci-profile-link">
        <Link href={`/admin/participants/${person.id}`}>Open profile →</Link>
      </p>
    </div>
  );
}

export function CheckInView() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckInResult | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!busy && !error) {
      if (result?.action === "checked_in") {
        inputRef.current?.focus();
      }
    }
  }, [busy, error, result]);

  async function submit(undo = false) {
    const registrationNumber = value.trim();
    if (!registrationNumber) {
      setError("Enter a registration number, for example OKAFOR_014.");
      inputRef.current?.focus();
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registrationNumber, undo }),
      });
      const data = (await response.json().catch(() => null)) as
        | ApiOk
        | ApiErr
        | null;

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      if (response.ok && data && data.ok) {
        setResult(data);
        if (data.action === "checked_in") {
          setValue("");
        }
        return;
      }

      setResult(null);
      setError(
        (data && "error" in data && data.error) ||
          "We could not complete check-in. Please try again."
      );
    } catch {
      setResult(null);
      setError("Network problem. Please try again.");
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submit(false);
  }

  const banner =
    result?.action === "checked_in"
      ? { kind: "ok" as const, text: "Checked in successfully." }
      : result?.action === "already"
        ? {
            kind: "warn" as const,
            text: "Already checked in. Presence was recorded earlier.",
          }
        : result?.action === "undone"
          ? { kind: "ok" as const, text: "Check-in cleared." }
          : null;

  return (
    <>
      <h1 className="ad-h1">On-site check-in</h1>
      <p className="ad-sub">
        Registration staff: enter each member&apos;s registration number from
        their card, then confirm check-in. Validations run against the live
        register.
      </p>

      <form className="ci-form ad-panel" onSubmit={onSubmit}>
        <div className="ad-field">
          <label htmlFor="ci-reg">Registration number</label>
          <input
            ref={inputRef}
            id="ci-reg"
            name="registrationNumber"
            className="ad-input ci-input"
            value={value}
            onChange={(e) => setValue(e.target.value.toUpperCase())}
            placeholder="e.g. OKAFOR_014"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            disabled={busy}
            aria-invalid={error ? true : undefined}
          />
        </div>
        <div className="ci-actions">
          <button type="submit" className="ad-btn ci-submit" disabled={busy}>
            {busy ? "Checking…" : "Check in"}
          </button>
          {result?.person.checkedIn && result.action !== "undone" && (
            <button
              type="button"
              className="ad-btn ad-btn--outline"
              disabled={busy}
              onClick={() => void submit(true)}
            >
              Undo check-in
            </button>
          )}
        </div>
        {error && (
          <p className="ad-error" role="alert">
            {error}
          </p>
        )}
        {banner && (
          <p
            className={
              banner.kind === "ok" ? "ci-banner ci-banner--ok" : "ci-banner ci-banner--warn"
            }
            role="status"
          >
            {banner.text}
          </p>
        )}
      </form>

      {result && (
        <section className="ci-result" aria-live="polite">
          <PersonCard person={result.person} highlight />
          {result.family.length > 0 && (
            <div className="ci-family">
              <h2 className="ci-family-title">Same registration</h2>
              <p className="ad-sub" style={{ marginTop: 0 }}>
                Other people on this card. Check each one in with their own
                number.
              </p>
              <div className="ci-family-grid">
                {result.family.map((member) => (
                  <PersonCard key={member.id} person={member} />
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
}
