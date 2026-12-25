"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Profile } from "@/lib/admin-participants";
import { REGIONS, assembliesForRegion, type Region } from "@/lib/constants";
import { MONTHS, daysInMonth } from "@/lib/dates";
import { formatName } from "@/lib/names";
import { formatPhoneLocal } from "@/lib/validation";
import { ConfirmDialog } from "./ConfirmDialog";

type Form = {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  gender: string;
  attendeeType: string;
  region: string;
  assembly: string;
  dobMonth: string;
  dobDay: string;
};

const LABEL: Record<keyof Form, string> = {
  firstName: "First name",
  lastName: "Last name",
  phone: "Phone",
  email: "Email",
  gender: "Gender",
  attendeeType: "Member / Invitee",
  region: "Region",
  assembly: "Assembly",
  dobMonth: "Birth month",
  dobDay: "Birth day",
};

function initial(p: Profile): Form {
  return {
    firstName: formatName(p.firstName),
    lastName: formatName(p.lastName),
    phone: p.phone ? formatPhoneLocal(p.phone) : "",
    email: p.email ?? "",
    gender: p.gender ?? "",
    attendeeType: p.attendeeType === "invitee" ? "invitee" : "member",
    region: p.region,
    assembly: p.assembly,
    dobMonth: p.dobMonth ? String(p.dobMonth) : "",
    dobDay: p.dobDay ? String(p.dobDay) : "",
  };
}

export function EditParticipant({ profile: p }: { profile: Profile }) {
  const router = useRouter();
  const isChild = p.type === "child";
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(() => initial(p));
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const original = initial(p);
  const fields: (keyof Form)[] = isChild
    ? ["firstName", "lastName", "dobMonth", "dobDay"]
    : [
        "firstName",
        "lastName",
        "phone",
        "email",
        "gender",
        "attendeeType",
        "region",
        "assembly",
        "dobMonth",
        "dobDay",
      ];
  const changes = fields.filter((k) => form[k].trim() !== original[k].trim());
  const movesFamily =
    !isChild &&
    (changes.includes("region") ||
      changes.includes("assembly") ||
      changes.includes("attendeeType"));

  function set<K extends keyof Form>(key: K, value: string) {
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === "region") next.assembly = "";
      if (key === "attendeeType" && value === "invitee") {
        next.region = "";
        next.assembly = "";
      }
      if (key === "dobMonth" && Number(next.dobDay) > daysInMonth(Number(value))) {
        next.dobDay = "";
      }
      return next;
    });
  }

  function review() {
    setError(null);
    setFieldErrors({});
    const missing: Record<string, string> = {};
    for (const k of ["firstName", "lastName"] as const) {
      if (!form[k].trim()) missing[k] = "Required";
    }
    /* Phone and birthday are optional, but a birthday needs both parts. */
    if (form.dobMonth && !form.dobDay) missing.dobDay = "Select the day, or clear the month";
    if (form.dobDay && !form.dobMonth) missing.dobMonth = "Select the month, or clear the day";
    if (!isChild) {
      if (!form.attendeeType) missing.attendeeType = "Required";
      if (form.attendeeType === "member") {
        if (!form.region) missing.region = "Required";
        if (!form.assembly) missing.assembly = "Required";
      }
    }
    if (Object.keys(missing).length > 0) {
      setFieldErrors(missing);
      return;
    }
    if (changes.length === 0) {
      setError("You have not changed anything.");
      return;
    }
    setConfirming(true);
  }

  async function save() {
    setBusy(true);
    setError(null);
    const body: Record<string, unknown> = {
      firstName: form.firstName,
      lastName: form.lastName,
      dobMonth: form.dobMonth,
      dobDay: form.dobDay,
    };
    if (!isChild) {
      Object.assign(body, {
        phone: form.phone,
        email: form.email,
        gender: form.gender,
        attendeeType: form.attendeeType,
        region: form.attendeeType === "member" ? form.region : "",
        assembly: form.attendeeType === "member" ? form.assembly : "",
      });
    }
    try {
      const response = await fetch(`/api/admin/participants/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fields: body,
          expectedUpdatedAt: p.updatedAt,
          reason: reason.trim() || undefined,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        issues?: { path: string; message: string }[];
      } | null;

      if (response.ok && data?.ok) {
        setSaved(true);
        setOpen(false);
        setConfirming(false);
        router.refresh();
        return;
      }
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setConfirming(false);
      setError(data?.error ?? "We could not save the changes.");
      if (data?.issues) {
        setFieldErrors(
          Object.fromEntries(data.issues.map((i) => [i.path, i.message]))
        );
      }
    } catch {
      setConfirming(false);
      setError("Network problem. Nothing was saved. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <section className="ad-panel">
        <h2>Edit details</h2>
        {saved && <p className="ad-ok" role="status">Changes saved.</p>}
        <p className="ad-muted">
          Corrections are recorded in the activity history with the old and new
          values.
        </p>
        <button type="button" className="ad-btn" onClick={() => { setSaved(false); setForm(initial(p)); setReason(""); setOpen(true); }}>
          Edit this record
        </button>
      </section>
    );
  }

  const months = MONTHS.map((name, i) => ({ value: String(i + 1), label: name }));
  const days = Array.from({ length: daysInMonth(Number(form.dobMonth)) }, (_, i) => String(i + 1));
  const assemblies = REGIONS.includes(form.region as Region)
    ? assembliesForRegion(form.region as Region)
    : [];

  const Err = ({ k }: { k: string }) =>
    fieldErrors[k] ? <span role="alert" className="ad-error">{fieldErrors[k]}</span> : null;

  const summary = changes
    .map((k) => `${LABEL[k]}: ${original[k] || "—"} → ${form[k] || "—"}`)
    .join("; ");
  const kidCount = p.children.length;

  return (
    <section className="ad-panel">
      <h2>Edit details</h2>
      <form
        noValidate
        className="ad-filters"
        onSubmit={(e) => {
          e.preventDefault();
          review();
        }}
      >
        <div className="ad-field">
          <label htmlFor="e-first">First name</label>
          <input id="e-first" className="ad-input" value={form.firstName} onChange={(e) => set("firstName", e.target.value)} autoComplete="off" />
          <Err k="firstName" />
        </div>
        <div className="ad-field">
          <label htmlFor="e-last">Last name</label>
          <input id="e-last" className="ad-input" value={form.lastName} onChange={(e) => set("lastName", e.target.value)} autoComplete="off" />
          <Err k="lastName" />
        </div>
        {!isChild && (
          <>
            <div className="ad-field">
              <label htmlFor="e-phone">Phone (optional)</label>
              <input id="e-phone" type="tel" inputMode="tel" className="ad-input" value={form.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="off" />
              <Err k="phone" />
            </div>
            <div className="ad-field">
              <label htmlFor="e-email">Email (optional)</label>
              <input id="e-email" type="email" inputMode="email" className="ad-input" value={form.email} onChange={(e) => set("email", e.target.value)} autoComplete="off" />
              <Err k="email" />
            </div>
            <div className="ad-field">
              <label htmlFor="e-gender">Gender (decides the hostel)</label>
              <select
                id="e-gender"
                className="ad-input"
                value={form.gender}
                onChange={(e) => set("gender", e.target.value)}
              >
                {!p.gender && <option value="">Not set</option>}
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
              <Err k="gender" />
            </div>
            <div className="ad-field">
              <label htmlFor="e-attendee">Member / Invitee</label>
              <select
                id="e-attendee"
                className="ad-input"
                value={form.attendeeType}
                onChange={(e) => set("attendeeType", e.target.value)}
              >
                <option value="member">Member</option>
                <option value="invitee">Invitee</option>
              </select>
              <Err k="attendeeType" />
            </div>
            {form.attendeeType === "member" && (
              <>
                <div className="ad-field">
                  <label htmlFor="e-region">Region</label>
                  <select id="e-region" className="ad-input" value={form.region} onChange={(e) => set("region", e.target.value)}>
                    <option value="">Select a region</option>
                    {REGIONS.map((r) => (<option key={r} value={r}>{r}</option>))}
                  </select>
                  <Err k="region" />
                </div>
                <div className="ad-field">
                  <label htmlFor="e-assembly">Assembly</label>
                  <select id="e-assembly" className="ad-input" value={form.assembly} onChange={(e) => set("assembly", e.target.value)}>
                    <option value="">Select an assembly</option>
                    {assemblies.map((a) => (<option key={a.name} value={a.name}>{a.name}</option>))}
                  </select>
                  <Err k="assembly" />
                </div>
              </>
            )}
          </>
        )}
        <div className="ad-field">
          <label htmlFor="e-month">Birth month (optional)</label>
          <select id="e-month" className="ad-input" value={form.dobMonth} onChange={(e) => set("dobMonth", e.target.value)}>
            <option value="">Month</option>
            {months.map((m) => (<option key={m.value} value={m.value}>{m.label}</option>))}
          </select>
          <Err k="dobMonth" />
        </div>
        <div className="ad-field">
          <label htmlFor="e-day">Birth day (optional)</label>
          <select id="e-day" className="ad-input" value={form.dobDay} onChange={(e) => set("dobDay", e.target.value)}>
            <option value="">Day</option>
            {days.map((d) => (<option key={d} value={d}>{d}</option>))}
          </select>
          <Err k="dobDay" />
        </div>
        <div className="ad-field ad-field--wide">
          <label htmlFor="e-reason">Reason for the change (optional)</label>
          <input id="e-reason" className="ad-input" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} autoComplete="off" />
        </div>
        {isChild && (
          <p className="ad-muted ad-field--wide">
            Member / invitee status, assembly and region follow the guardian, so
            they are changed on the guardian&apos;s record.
          </p>
        )}
        {error && <p role="alert" className="ad-error ad-field--wide">{error}</p>}
        <div className="ad-filter-actions">
          <button type="submit" className="ad-btn">Review changes</button>
          <button
            type="button"
            className="ad-btn ad-btn--outline"
            onClick={() => { setOpen(false); setForm(initial(p)); setError(null); setFieldErrors({}); }}
          >
            Cancel
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={confirming}
        busy={busy}
        title="Save these changes?"
        message={`${summary}.${
          changes.includes("gender")
            ? " The family's hostel is set from the gender (an existing hostel that still fits is kept)."
            : ""
        }${
          movesFamily && kidCount > 0
            ? ` This also updates ${kidCount} ${kidCount === 1 ? "child" : "children"} (member/invitee, assembly and region follow the guardian).`
            : ""
        } The old values stay in the activity history.`}
        confirmLabel="Yes, save changes"
        onConfirm={save}
        onCancel={() => setConfirming(false)}
      />
    </section>
  );
                                         }
