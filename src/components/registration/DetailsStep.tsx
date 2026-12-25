"use client";

import { SelectField, TextField } from "@/components/ui/Fields";
import { REGIONS, assembliesForRegion, type Region } from "@/lib/constants";
import { DobFields } from "./DobFields";
import type { FieldErrors, GuardianForm } from "./form-types";

const regionOptions = REGIONS.map((r) => ({ value: r, label: r }));

const genderOptions = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
];

const attendeeTypeOptions = [
  { value: "member", label: "Member" },
  { value: "invitee", label: "Invitee" },
];

export function DetailsStep({
  value,
  errors,
  onChange,
}: {
  value: GuardianForm;
  errors: FieldErrors;
  onChange: (patch: Partial<GuardianForm>) => void;
}) {
  const err = (field: string) => errors[`guardian.${field}`];
  const isMember = value.attendeeType === "member";
  const regionIsValid = (REGIONS as readonly string[]).includes(value.region);
  const assemblyOptions = regionIsValid
    ? assembliesForRegion(value.region as Region).map((a) => ({
        value: a.name,
        label: a.name,
      }))
    : [];

  function setAttendeeType(next: string) {
    if (next === "invitee") {
      onChange({ attendeeType: next, region: "", assembly: "" });
    } else {
      onChange({ attendeeType: next });
    }
  }

  return (
    <div className="mt-6 space-y-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <TextField
          id="guardian-first-name"
          label="First name"
          autoComplete="given-name"
          value={value.firstName}
          onChange={(e) => onChange({ firstName: e.target.value })}
          error={err("firstName")}
        />
        <TextField
          id="guardian-last-name"
          label="Last name"
          autoComplete="family-name"
          value={value.lastName}
          onChange={(e) => onChange({ lastName: e.target.value })}
          error={err("lastName")}
        />
      </div>

      <TextField
        id="guardian-phone"
        label="Phone number"
        optional
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="08012345678"
        value={value.phone}
        onChange={(e) => onChange({ phone: e.target.value })}
        error={err("phone")}
      />

      <TextField
        id="guardian-email"
        label="Email"
        optional
        type="email"
        inputMode="email"
        autoComplete="email"
        value={value.email}
        onChange={(e) => onChange({ email: e.target.value })}
        error={err("email")}
      />

      <SelectField
        id="guardian-gender"
        label="Gender"
        placeholder="Select one"
        options={genderOptions}
        value={value.gender}
        onChange={(e) => onChange({ gender: e.target.value })}
        error={err("gender")}
      />

      <SelectField
        id="guardian-attendee-type"
        label="I am registering as"
        placeholder="Select one"
        options={attendeeTypeOptions}
        value={value.attendeeType}
        onChange={(e) => setAttendeeType(e.target.value)}
        error={err("attendeeType")}
      />

      {isMember && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <SelectField
            id="guardian-region"
            label="Region"
            placeholder="Select region"
            options={regionOptions}
            value={value.region}
            onChange={(e) => onChange({ region: e.target.value, assembly: "" })}
            error={err("region")}
          />
          <SelectField
            id="guardian-assembly"
            label="Assembly"
            placeholder="Select assembly"
            options={assemblyOptions}
            value={value.assembly}
            disabled={!regionIsValid}
            hint={regionIsValid ? undefined : "Choose your region first."}
            onChange={(e) => onChange({ assembly: e.target.value })}
            error={err("assembly")}
          />
        </div>
      )}

      <DobFields
        idPrefix="guardian"
        month={value.dobMonth}
        day={value.dobDay}
        monthError={err("dobMonth")}
        dayError={err("dobDay")}
        onChange={(v) => onChange(v)}
      />
    </div>
  );
}
