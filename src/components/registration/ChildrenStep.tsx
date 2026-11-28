"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Fields";
import { MAX_CHILDREN } from "@/lib/constants";
import { DobFields } from "./DobFields";
import type { ChildForm, ChildrenChoice, FieldErrors } from "./form-types";

function ChoiceCard({
  id,
  checked,
  onSelect,
  children,
}: {
  id: string;
  checked: boolean;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <label
      htmlFor={id}
      className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 ${
        checked
          ? "border-gold-500 bg-gold-400/20"
          : "border-ink-500/30 bg-white"
      }`}
    >
      <input
        id={id}
        type="radio"
        name="registering-children"
        checked={checked}
        onChange={onSelect}
        className="h-5 w-5 accent-burgundy-700"
      />
      <span className="text-base font-medium text-ink-900">{children}</span>
    </label>
  );
}

export function ChildrenStep({
  choice,
  kids,
  errors,
  onChoose,
  onChildChange,
  onAddChild,
  onRemoveChild,
}: {
  choice: ChildrenChoice;
  kids: ChildForm[];
  errors: FieldErrors;
  onChoose: (choice: ChildrenChoice) => void;
  onChildChange: (index: number, patch: Partial<ChildForm>) => void;
  onAddChild: () => void;
  onRemoveChild: (index: number) => void;
}) {
  return (
    <div className="mt-6">
      <fieldset>
        <legend className="mb-3 text-lg font-semibold text-ink-900">
          Are you registering children?
        </legend>
        <div className="space-y-3">
          <ChoiceCard
            id="choice-yes"
            checked={choice === "yes"}
            onSelect={() => onChoose("yes")}
          >
            Yes, I am registering children.
          </ChoiceCard>
          <ChoiceCard
            id="choice-no"
            checked={choice === "no"}
            onSelect={() => onChoose("no")}
          >
            No, just myself.
          </ChoiceCard>
        </div>
        {errors.choice && (
          <p role="alert" className="mt-2 text-sm font-medium text-burgundy-600">
            {errors.choice}
          </p>
        )}
      </fieldset>

      {choice === "yes" && (
        <div className="mt-6 space-y-5">
          {kids.map((kid, i) => (
            <section
              key={kid.key}
              aria-label={`Child ${i + 1}`}
              className="rounded-2xl border border-ink-500/30 bg-white p-4 sm:p-5"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="font-display text-xl uppercase text-burgundy-800">
                  Child {i + 1}
                </h3>
                <Button
                  variant="secondary"
                  className="min-h-10 px-4 py-2 text-sm"
                  aria-label={`Remove child ${i + 1}`}
                  onClick={() => onRemoveChild(i)}
                >
                  Remove
                </Button>
              </div>
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <TextField
                    id={`child-${i}-first-name`}
                    label="First name"
                    value={kid.firstName}
                    onChange={(e) =>
                      onChildChange(i, { firstName: e.target.value })
                    }
                    error={errors[`children.${i}.firstName`]}
                  />
                  <TextField
                    id={`child-${i}-last-name`}
                    label="Last name"
                    value={kid.lastName}
                    onChange={(e) =>
                      onChildChange(i, { lastName: e.target.value })
                    }
                    error={errors[`children.${i}.lastName`]}
                  />
                </div>
                <DobFields
                  idPrefix={`child-${i}`}
                  month={kid.dobMonth}
                  day={kid.dobDay}
                  monthError={errors[`children.${i}.dobMonth`]}
                  dayError={errors[`children.${i}.dobDay`]}
                  onChange={(v) => onChildChange(i, v)}
                />
              </div>
            </section>
          ))}

          {errors.children && (
            <p role="alert" className="text-sm font-medium text-burgundy-600">
              {errors.children}
            </p>
          )}

          <div>
            <Button
              variant="secondary"
              className="w-full sm:w-auto"
              disabled={kids.length >= MAX_CHILDREN}
              onClick={onAddChild}
            >
              + Add Another Child
            </Button>
            {kids.length >= MAX_CHILDREN && (
              <p className="mt-2 text-sm text-ink-500">
                You have reached the maximum of {MAX_CHILDREN} children.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
