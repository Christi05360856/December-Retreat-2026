import { z } from "zod";
import {
  ATTENDEE_TYPES,
  MAX_CHILDREN,
  REGIONS,
  isAssemblyInRegion,
} from "@/lib/constants";
import { GENDERS } from "@/lib/gender";
import { normalizeNameKey } from "@/lib/ids";
import { formatName } from "@/lib/names";

const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u;
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function normalizePhone(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s\-().]/g, "");
  if (/^0[789][01]\d{8}$/.test(cleaned)) return "+234" + cleaned.slice(1);
  if (/^\+?234[789][01]\d{8}$/.test(cleaned)) {
    return cleaned.startsWith("+") ? cleaned : "+" + cleaned;
  }
  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) return cleaned;
  return null;
}

export function formatPhoneLocal(e164: string): string {
  return e164.startsWith("+234") ? "0" + e164.slice(4) : e164;
}

/* One shared name formatter lives in names.ts; re-exported so existing imports keep working. */
export { formatName } from "@/lib/names";

const nameSchema = z
  .string({ required_error: "This field is required" })
  .transform((v) => formatName(v.trim().replace(/\s+/g, " ")))
  .pipe(
    z
      .string()
      .min(1, "This field is required")
      .max(60, "Please use 60 characters or fewer")
      .regex(
        NAME_PATTERN,
        "Use letters only (spaces, hyphens and apostrophes are allowed)"
      )
  );

/* Optional: left empty it is stored as nothing (null). */
const phoneSchema = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v ?? null),
  z
    .string()
    .nullable()
    .transform((v, ctx) => {
      if (v === null) return null;
      const normalized = normalizePhone(v);
      if (!normalized) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter a valid phone number, e.g. 08012345678 or +2348012345678",
        });
        return z.NEVER;
      }
      return normalized;
    })
);

const emailSchema = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
  z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address")
    .max(120, "Email is too long")
    .optional()
);

/* Birthday is optional: an empty month or day is stored as null. */
const emptyToNull = (v: unknown) =>
  v === "" || v === undefined || v === null ? null : v;

const monthSchema = z.preprocess(
  emptyToNull,
  z.coerce
    .number({ invalid_type_error: "Select a month" })
    .int("Select a month")
    .min(1, "Select a month")
    .max(12, "Select a month")
    .nullable()
);

const daySchema = z.preprocess(
  emptyToNull,
  z.coerce
    .number({ invalid_type_error: "Select a day" })
    .int("Select a day")
    .min(1, "Select a day")
    .max(31, "Select a day")
    .nullable()
);

function monthDayIsValid(month: number, day: number): boolean {
  return day <= DAYS_IN_MONTH[month - 1];
}

/* Both or neither; when both are given the date must exist. */
function checkBirthday(
  month: number | null,
  day: number | null,
  ctx: z.RefinementCtx
) {
  if (month === null && day === null) return;
  if (month === null) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["dobMonth"],
      message: "Select the month, or leave both empty",
    });
  } else if (day === null) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["dobDay"],
      message: "Select the day, or leave both empty",
    });
  } else if (!monthDayIsValid(month, day)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["dobDay"],
      message: "This day does not exist in the selected month",
    });
  }
}

/* Required when registering. */
const genderRequiredSchema = z.enum(GENDERS, {
  errorMap: () => ({ message: "Select your gender" }),
});

/*
  Optional when an administrator edits an older record that was registered
  before gender was collected, so unrelated corrections are never blocked.
  An empty value means "leave as it is".
*/
const genderOptionalSchema = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  z
    .enum(GENDERS, { errorMap: () => ({ message: "Select male or female" }) })
    .optional()
);

const guardianShape = {
  firstName: nameSchema,
  lastName: nameSchema,
  phone: phoneSchema,
  email: emailSchema,
  attendeeType: z.enum(ATTENDEE_TYPES, {
    errorMap: () => ({ message: "Select whether you are a member or an invitee" }),
  }),
  region: z.string().optional().default(""),
  assembly: z.string().optional().default(""),
  dobMonth: monthSchema,
  dobDay: daySchema,
};

type GuardianRuleInput = {
  attendeeType: string;
  region?: string;
  assembly?: string;
  dobMonth: number | null;
  dobDay: number | null;
};

function guardianRules(data: GuardianRuleInput, ctx: z.RefinementCtx) {
    checkBirthday(data.dobMonth, data.dobDay, ctx);

    if (data.attendeeType === "member") {
      if (!(REGIONS as readonly string[]).includes(data.region ?? "")) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["region"],
          message: "Select a region",
        });
      }
      if (!data.assembly || data.assembly.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["assembly"],
          message: "Select an assembly",
        });
      } else if (
        data.region &&
        !isAssemblyInRegion(data.assembly, data.region)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["assembly"],
          message: "Select an assembly that belongs to the chosen region",
        });
      }
    }
}

const guardianSchema = z
  .object({ ...guardianShape, gender: genderRequiredSchema })
  .superRefine(guardianRules);

const guardianEditSchema = z
  .object({ ...guardianShape, gender: genderOptionalSchema })
  .superRefine(guardianRules);

const childSchema = z
  .object({
    firstName: nameSchema,
    lastName: nameSchema,
    dobMonth: monthSchema,
    dobDay: daySchema,
  })
  .superRefine((data, ctx) => {
    checkBirthday(data.dobMonth, data.dobDay, ctx);
  });

export const registrationSchema = z
  .object({
    requestKey: z
      .string()
      .min(16)
      .max(64)
      .regex(/^[A-Za-z0-9_-]+$/),
    guardian: guardianSchema,
    children: z
      .array(childSchema)
      .max(MAX_CHILDREN, `You can register up to ${MAX_CHILDREN} children at once`)
      .default([]),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    data.children.forEach((child, index) => {
      const key = [
        normalizeNameKey(child.firstName),
        normalizeNameKey(child.lastName),
        child.dobMonth ?? "",
        child.dobDay ?? "",
      ].join("|");
      if (seen.has(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["children", index, "firstName"],
          message: "This child has already been added above.",
        });
      }
      seen.add(key);
    });
  });

export type RegistrationInput = z.infer<typeof registrationSchema>;

/* The same rules are used when an administrator edits a record. */
export const adultFieldsSchema = guardianEditSchema;
export const childFieldsSchema = childSchema;

export const editRequestSchema = z.object({
  fields: z.record(z.unknown()),
  expectedUpdatedAt: z.string().max(40).nullable().default(null),
  reason: z
    .string()
    .trim()
    .max(200, "Please keep the reason under 200 characters")
    .optional(),
});
