"use client";

import { Button } from "@/components/ui/Button";
import { formatMonthDay } from "@/lib/dates";
import { formatName, formatPhoneLocal, normalizePhone } from "@/lib/validation";
import type { FormState } from "./form-types";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:gap-4">
      <dt className="w-40 shrink-0 text-sm font-semibold text-ink-700">
        {label}
      </dt>
      <dd className="min-w-0 break-words text-base text-ink-900">{value}</dd>
    </div>
  );
}

export function ReviewStep({
  form,
  submitting,
  error,
  onEdit,
  onConfirm,
}: {
  form: FormState;
  submitting: boolean;
  error: string | null;
  onEdit: () => void;
  onConfirm: () => void;
}) {
  const g = form.guardian;
  const normalized = normalizePhone(g.phone);
  const phoneDisplay = g.phone.trim()
    ? normalized
      ? formatPhoneLocal(normalized)
      : g.phone
    : "Not provided";
  const kids = form.choice === "yes" ? form.kids : [];

  return (
    <div className="mt-6">
      <div className="rounded-2xl border-2 border-gold-500 bg-gold-400/20 p-4 text-base text-ink-900">
        <span aria-hidden="true">⚠ </span>
        <strong>IMPORTANT:</strong> Please carefully review your information
        before submitting. Submitted information may not be directly editable.
        If you discover an error after registration, please contact the retreat
        administrator.
      </div>

      <section className="mt-6 rounded-2xl border border-ink-500/30 bg-white p-4 sm:p-5">
        <h3 className="font-display text-xl uppercase text-burgundy-800">
          Your details
        </h3>
        <dl className="mt-2 divide-y divide-ink-500/15">
          <Row label="Name" value={formatName(`${g.firstName.trim()} ${g.lastName.trim()}`)} />
          <Row label="Phone" value={phoneDisplay} />
          <Row
            label="Gender"
            value={g.gender === "male" ? "Male" : g.gender === "female" ? "Female" : ""}
          />
          <Row label="Email" value={g.email.trim() || "Not provided"} />
          <Row
            label="Registering as"
            value={g.attendeeType === "invitee" ? "Invitee" : "Member"}
          />
          {g.attendeeType === "member" && (
            <>
              <Row label="Region" value={g.region} />
              <Row label="Assembly" value={g.assembly} />
            </>
          )}
          <Row
            label="Date of birth"
            value={formatMonthDay(
              g.dobMonth ? Number(g.dobMonth) : null,
              g.dobDay ? Number(g.dobDay) : null
            )}
          />
        </dl>
      </section>

      <section className="mt-5 rounded-2xl border border-ink-500/30 bg-white p-4 sm:p-5">
        <h3 className="font-display text-xl uppercase text-burgundy-800">
          Children {kids.length > 0 ? `(${kids.length})` : ""}
        </h3>
        {kids.length === 0 ? (
          <p className="mt-2 text-base text-ink-700">
            No children. You are registering only yourself.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-ink-500/15">
            {kids.map((kid, i) => (
              <li key={kid.key} className="py-2">
                <p className="break-words text-base font-medium text-ink-900">
                  {i + 1}. {formatName(`${kid.firstName.trim()} ${kid.lastName.trim()}`)}
                </p>
                <p className="text-sm text-ink-700">
                  Date of birth:{" "}
                  {formatMonthDay(
                    kid.dobMonth ? Number(kid.dobMonth) : null,
                    kid.dobDay ? Number(kid.dobDay) : null
                  )}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-burgundy-600 bg-burgundy-600/10 p-3 text-base font-medium text-burgundy-800"
        >
          {error}
        </p>
      )}

      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button
          variant="secondary"
          onClick={onEdit}
          disabled={submitting}
          className="w-full sm:w-auto"
        >
          Edit Details
        </Button>
        <Button
          onClick={onConfirm}
          disabled={submitting}
          aria-busy={submitting}
          className="w-full sm:w-auto"
        >
          {submitting ? "Saving your registration…" : "Confirm & Register"}
        </Button>
      </div>
    </div>
  );
}
