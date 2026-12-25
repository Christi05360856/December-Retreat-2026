"use client";

import { SelectField } from "@/components/ui/Fields";
import { MONTHS, daysInMonth } from "@/lib/dates";

const monthOptions = MONTHS.map((name, i) => ({
  value: String(i + 1),
  label: name,
}));

export function DobFields({
  idPrefix,
  month,
  day,
  monthError,
  dayError,
  onChange,
}: {
  idPrefix: string;
  month: string;
  day: string;
  monthError?: string;
  dayError?: string;
  onChange: (value: { dobMonth: string; dobDay: string }) => void;
}) {
  const maxDay = daysInMonth(Number(month));
  const dayOptions = Array.from({ length: maxDay }, (_, i) => ({
    value: String(i + 1),
    label: String(i + 1),
  }));

  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-semibold text-ink-900">
        Date of birth{" "}
        <span className="font-normal text-ink-500">
          (optional, month and day only)
        </span>
      </legend>
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          id={`${idPrefix}-month`}
          label="Month"
          placeholder="Month"
          options={monthOptions}
          value={month}
          error={monthError}
          onChange={(e) => {
            const nextMonth = e.target.value;
            const keepDay =
              day !== "" && Number(day) <= daysInMonth(Number(nextMonth));
            onChange({ dobMonth: nextMonth, dobDay: keepDay ? day : "" });
          }}
        />
        <SelectField
          id={`${idPrefix}-day`}
          label="Day"
          placeholder="Day"
          options={dayOptions}
          value={day}
          error={dayError}
          onChange={(e) => onChange({ dobMonth: month, dobDay: e.target.value })}
        />
      </div>
    </fieldset>
  );
}
