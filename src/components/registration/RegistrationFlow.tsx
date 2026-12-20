"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { MAX_CHILDREN } from "@/lib/constants";
import { registrationSchema } from "@/lib/validation";
import { ChildrenStep } from "./ChildrenStep";
import { DetailsStep } from "./DetailsStep";
import { ReviewStep } from "./ReviewStep";
import {
  initialForm,
  newChild,
  randomKey,
  type ChildForm,
  type ChildrenChoice,
  type FieldErrors,
  type FormState,
  type GuardianForm,
} from "./form-types";

type Step = "details" | "children" | "review";

const STEP_ORDER: Step[] = ["details", "children", "review"];
const STEP_TITLES: Record<Step, string> = {
  details: "Your details",
  children: "Children",
  review: "Review & confirm",
};
const DRAFT_KEY = "lcdai:registration-draft";
const REQUEST_KEY_STORE = "lcdai:registration-request";
const PLACEHOLDER_KEY = "0000000000000000";

interface ApiResponse {
  ok?: boolean;
  error?: string;
  issues?: { path: string; message: string }[];
  card?: { groupId?: string };
}

const isGuardianKey = (k: string) => k.startsWith("guardian.");
const isChildrenKey = (k: string) =>
  k === "choice" || k === "children" || k.startsWith("children.");

function pickErrors(
  errors: FieldErrors,
  predicate: (key: string) => boolean
): FieldErrors {
  return Object.fromEntries(
    Object.entries(errors).filter(([key]) => predicate(key))
  );
}

function toErrors(issues: { path: string; message: string }[]): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of issues) {
    if (issue.path && !(issue.path in out)) out[issue.path] = issue.message;
  }
  return out;
}

function buildPayload(form: FormState, requestKey: string) {
  const g = form.guardian;
  const isMember = g.attendeeType === "member";
  return {
    requestKey,
    guardian: {
      firstName: g.firstName,
      lastName: g.lastName,
      phone: g.phone,
      email: g.email,
      gender: g.gender,
      attendeeType: g.attendeeType,
      region: isMember ? g.region : "",
      assembly: isMember ? g.assembly : "",
      dobMonth: g.dobMonth,
      dobDay: g.dobDay,
    },
    children:
      form.choice === "yes"
        ? form.kids.map((k) => ({
            firstName: k.firstName,
            lastName: k.lastName,
            dobMonth: k.dobMonth,
            dobDay: k.dobDay,
          }))
        : [],
  };
}

function getRequestKey(fingerprint: string): string {
  try {
    const raw = sessionStorage.getItem(REQUEST_KEY_STORE);
    if (raw) {
      const saved = JSON.parse(raw) as {
        key?: string;
        fingerprint?: string;
      } | null;
      if (
        saved &&
        saved.fingerprint === fingerprint &&
        typeof saved.key === "string" &&
        saved.key.length >= 16
      ) {
        return saved.key;
      }
    }
  } catch {
    // Storage is optional.
  }
  const key = randomKey();
  try {
    sessionStorage.setItem(
      REQUEST_KEY_STORE,
      JSON.stringify({ key, fingerprint })
    );
  } catch {
    // Storage is optional.
  }
  return key;
}

function validateForm(form: FormState): FieldErrors {
  const result = registrationSchema.safeParse(
    buildPayload(form, PLACEHOLDER_KEY)
  );
  const errors: FieldErrors = result.success
    ? {}
    : toErrors(
        result.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        }))
      );

  if (form.choice === "unset") {
    errors.choice = "Please choose one of the options above.";
  } else if (form.choice === "yes" && form.kids.length === 0) {
    errors.children =
      "Add at least one child, or choose “No, just myself”.";
  }
  return errors;
}

function focusFirstError() {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (el) {
      el.focus();
      el.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  });
}

function restoreDraft(raw: string): FormState | null {
  try {
    const saved = JSON.parse(raw) as Partial<FormState> | null;
    if (!saved || typeof saved !== "object" || !saved.guardian) return null;
    const choice: ChildrenChoice =
      saved.choice === "yes" || saved.choice === "no" ? saved.choice : "unset";
    const kids: ChildForm[] = Array.isArray(saved.kids)
      ? saved.kids.map((k) => ({ ...newChild(), ...k }))
      : [];
    return {
      guardian: { ...initialForm.guardian, ...saved.guardian },
      choice,
      kids,
    };
  } catch {
    return null;
  }
}

export function RegistrationFlow() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("details");
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [slow, setSlow] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const submittingRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      const restored = raw ? restoreDraft(raw) : null;
      if (restored) setForm(restored);
    } catch {
      // Draft storage is optional.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form));
    } catch {
      // Draft storage is optional.
    }
  }, [form, hydrated]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, [step]);

  function clearErrors(predicate: (key: string) => boolean) {
    setErrors((prev) => pickErrors(prev, (key) => !predicate(key)));
  }

  function updateGuardian(patch: Partial<GuardianForm>) {
    setForm((prev) => ({ ...prev, guardian: { ...prev.guardian, ...patch } }));
    const touched = Object.keys(patch).map((k) => `guardian.${k}`);
    clearErrors((key) => touched.includes(key));
  }

  function chooseChildren(choice: ChildrenChoice) {
    setForm((prev) => ({
      ...prev,
      choice,
      kids:
        choice === "yes" && prev.kids.length === 0 ? [newChild()] : prev.kids,
    }));
    clearErrors((key) => key === "choice" || key === "children");
  }

  function updateChild(index: number, patch: Partial<ChildForm>) {
    setForm((prev) => ({
      ...prev,
      kids: prev.kids.map((k, i) => (i === index ? { ...k, ...patch } : k)),
    }));
    const touched = Object.keys(patch).map((k) => `children.${index}.${k}`);
    clearErrors((key) => touched.includes(key));
  }

  function addChild() {
    setForm((prev) =>
      prev.kids.length >= MAX_CHILDREN
        ? prev
        : { ...prev, kids: [...prev.kids, newChild()] }
    );
    clearErrors((key) => key === "children");
  }

  function removeChild(index: number) {
    setForm((prev) => ({
      ...prev,
      kids: prev.kids.filter((_, i) => i !== index),
    }));
    clearErrors(isChildrenKey);
  }

  function continueFromDetails() {
    const found = pickErrors(validateForm(form), isGuardianKey);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      focusFirstError();
      return;
    }
    setErrors({});
    setStep("children");
  }

  function continueFromChildren() {
    const found = pickErrors(validateForm(form), isChildrenKey);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      focusFirstError();
      return;
    }
    setErrors({});
    setSubmitError(null);
    setStep("review");
  }

  function editDetails() {
    setSubmitError(null);
    setStep("details");
  }

  function showErrorsAndStep(found: FieldErrors) {
    setErrors(found);
    const keys = Object.keys(found);
    if (keys.some(isGuardianKey)) setStep("details");
    else if (keys.some(isChildrenKey)) setStep("children");
    focusFirstError();
  }

  async function confirmAndRegister() {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSlow(false);
    setSubmitError(null);

    let navigating = false;
    const controller = new AbortController();
    const abortTimer = setTimeout(() => controller.abort(), 40000);
    const slowTimer = setTimeout(() => setSlow(true), 8000);

    try {
      const found = validateForm(form);
      if (Object.keys(found).length > 0) {
        showErrorsAndStep(found);
        return;
      }

      const fingerprint = JSON.stringify(buildPayload(form, ""));
      const requestKey = getRequestKey(fingerprint);

      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload(form, requestKey)),
        signal: controller.signal,
      });
      const data = (await response.json().catch(() => null)) as
        | ApiResponse
        | null;

      if (response.ok && data?.ok && data.card?.groupId) {
        navigating = true;
        try {
          sessionStorage.removeItem(DRAFT_KEY);
          sessionStorage.removeItem(REQUEST_KEY_STORE);
        } catch {
          // Ignore.
        }
        router.push(`/gift/${data.card.groupId}`);
        return;
      }

      const issues = data?.issues;
      if (Array.isArray(issues)) {
        const mappable = pickErrors(
          toErrors(issues),
          (k) => isGuardianKey(k) || isChildrenKey(k)
        );
        if (Object.keys(mappable).length > 0) {
          showErrorsAndStep(mappable);
          return;
        }
      }

      setSubmitError(
        data?.error ??
          "We could not save your registration. Please try again."
      );
    } catch {
      setSubmitError(
        "Network problem. Your details are still on this page. Please check your connection and tap Confirm & Register again. This will not create a duplicate."
      );
    } finally {
      clearTimeout(abortTimer);
      clearTimeout(slowTimer);
      if (!navigating) {
        submittingRef.current = false;
        setSubmitting(false);
        setSlow(false);
      }
    }
  }

  const stepIndex = STEP_ORDER.indexOf(step);

  return (
    <form noValidate onSubmit={(e) => e.preventDefault()}>
      <div>
        <p className="text-sm font-medium text-ink-700">
          Step {stepIndex + 1} of {STEP_ORDER.length}
        </p>
        <div className="mt-2 flex gap-2" aria-hidden="true">
          {STEP_ORDER.map((s, i) => (
            <span
              key={s}
              className={`h-1.5 flex-1 rounded-full ${
                i <= stepIndex ? "bg-gold-500" : "bg-ink-500/20"
              }`}
            />
          ))}
        </div>
      </div>

      <h2
        ref={headingRef}
        tabIndex={-1}
        className="mt-5 font-display text-3xl uppercase text-burgundy-800 focus:outline-none"
      >
        {STEP_TITLES[step]}
      </h2>

      {step === "details" && (
        <>
          <DetailsStep
            value={form.guardian}
            errors={errors}
            onChange={updateGuardian}
          />
          <div className="mt-8">
            <Button onClick={continueFromDetails} className="w-full sm:w-auto">
              Continue
            </Button>
          </div>
        </>
      )}

      {step === "children" && (
        <>
          <ChildrenStep
            choice={form.choice}
            kids={form.kids}
            errors={errors}
            onChoose={chooseChildren}
            onChildChange={updateChild}
            onAddChild={addChild}
            onRemoveChild={removeChild}
          />
          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <Button
              variant="secondary"
              onClick={() => setStep("details")}
              className="w-full sm:w-auto"
            >
              Back
            </Button>
            <Button onClick={continueFromChildren} className="w-full sm:w-auto">
              Review details
            </Button>
          </div>
        </>
      )}

      {step === "review" && (
        <>
          <ReviewStep
            form={form}
            submitting={submitting}
            error={submitError}
            onEdit={editDetails}
            onConfirm={confirmAndRegister}
          />
          {submitting && slow && (
            <p
              role="status"
              aria-live="polite"
              className="mt-4 rounded-xl bg-gold-400/20 p-3 text-sm text-ink-900"
            >
              Still saving… the network is slow. Please don’t close this page.
              If it stops, just tap Confirm & Register again. It will not create
              a duplicate.
            </p>
          )}
        </>
      )}
    </form>
  );
      }
