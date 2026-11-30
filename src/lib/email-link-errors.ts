/*
  Understands what Firebase says when it refuses to send a sign-in email.
  Pure functions only (no database, no network), so they are easy to test.
*/

export type FailureKind =
  | "quota" /* daily email allowance used up */
  | "config" /* Firebase / Google Cloud / Vercel setup problem */
  | "transient" /* Firebase down or network trouble: safe to retry */
  | "rejected"; /* Firebase refused this one request */

export interface FirebaseFailure {
  kind: FailureKind;
  status: number | null;
  code: string;
  message: string;
}

/* How long to stop asking Firebase after a failure that retrying cannot fix. */
export const COOLDOWN_MINUTES: Record<"quota" | "config", number> = {
  quota: 30,
  config: 5,
};

const QUOTA_CODES = new Set([
  "QUOTA_EXCEEDED",
  "TOO_MANY_ATTEMPTS_TRY_LATER",
  "RESOURCE_EXHAUSTED",
  "RATE_LIMIT_EXCEEDED",
]);

const CONFIG_CODES = new Set([
  "INVALID_CONTINUE_URI",
  "MISSING_CONTINUE_URI",
  "UNAUTHORIZED_DOMAIN",
  "OPERATION_NOT_ALLOWED",
  "CONFIGURATION_NOT_FOUND",
  "API_KEY_INVALID",
  "API_KEY_SERVICE_BLOCKED",
  "API_KEY_HTTP_REFERRER_BLOCKED",
  "INVALID_API_KEY",
  "PROJECT_NOT_FOUND",
  "BILLING_NOT_ENABLED",
  "MISSING_API_KEY",
]);

/* Pulls the useful part out of Firebase's JSON error reply. */
export function parseFirebaseBody(text: string): {
  code: string;
  message: string;
} {
  try {
    const parsed = JSON.parse(text) as {
      error?: {
        message?: unknown;
        status?: unknown;
        details?: { reason?: unknown }[];
      };
    };
    const error = parsed?.error;
    const raw = typeof error?.message === "string" ? error.message : "";
    const reason =
      typeof error?.details?.[0]?.reason === "string"
        ? error.details[0].reason
        : "";
    const lead = raw.match(/^[A-Z][A-Z0-9_]{2,}/)?.[0] ?? "";
    const status = typeof error?.status === "string" ? error.status : "";
    return {
      code: (reason || lead || status || "UNKNOWN").slice(0, 80),
      message: raw.slice(0, 160),
    };
  } catch {
    return { code: "UNPARSEABLE_REPLY", message: "" };
  }
}

export function classifyFailure(
  status: number | null,
  code: string,
  message: string
): FailureKind {
  const text = `${code} ${message}`.toLowerCase();

  if (status === 429 || QUOTA_CODES.has(code) || text.includes("quota")) {
    return "quota";
  }
  if (status === null || status >= 500) return "transient";
  if (
    status === 403 ||
    CONFIG_CODES.has(code) ||
    /api key|continue ?uri|unauthorized domain|not allowed|referer|referrer|configuration/.test(
      text
    )
  ) {
    return "config";
  }
  return "rejected";
}
