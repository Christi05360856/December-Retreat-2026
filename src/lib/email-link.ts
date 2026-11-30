import { createHash } from "node:crypto";
import { getDb } from "@/lib/firebase-admin";
import {
  COOLDOWN_MINUTES,
  classifyFailure,
  parseFirebaseBody,
  type FirebaseFailure,
} from "@/lib/email-link-errors";

export type SendResult =
  | { ok: true; attempts: number }
  | { ok: false; failure: FirebaseFailure; attempts: number };

const RETRY_DELAYS_MS = [400, 1200]; /* at most 3 tries, transient errors only */
const BLOCK_DOC = ["system", "emailLinkStatus"] as const;

/* A short fingerprint so logs never contain the real email address. */
export function emailId(email: string): string {
  return createHash("sha256").update(email.toLowerCase()).digest("hex").slice(0, 12);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* Never includes the API key or the sign-in link. */
function redact(text: string, secret: string | undefined): string {
  return secret ? text.split(secret).join("[key]") : text;
}

async function attemptOnce(
  email: string,
  site: string,
  apiKey: string
): Promise<FirebaseFailure | null> {
  let response: Response;
  try {
    response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Referer: `${site}/` },
        body: JSON.stringify({
          requestType: "EMAIL_SIGNIN",
          email,
          continueUrl: `${site}/admin/finish`,
          canHandleCodeInApp: true,
        }),
        signal: AbortSignal.timeout(8000),
      }
    );
  } catch (error) {
    return {
      kind: "transient",
      status: null,
      code: "NETWORK_ERROR",
      message: error instanceof Error ? error.name : "unknown",
    };
  }

  if (response.ok) return null;

  const { code, message } = parseFirebaseBody(await response.text().catch(() => ""));
  const safeMessage = redact(message, apiKey);
  return {
    kind: classifyFailure(response.status, code, safeMessage),
    status: response.status,
    code,
    message: safeMessage,
  };
}

/*
  Asks Firebase to email the sign-in link and WAITS for its answer.
  "ok" means Firebase accepted the request. It does not prove the email
  reached the inbox. Only transient failures are retried.
*/
export async function sendSignInLink(
  email: string,
  site: string
): Promise<SendResult> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      attempts: 0,
      failure: {
        kind: "config",
        status: null,
        code: "MISSING_API_KEY",
        message: "NEXT_PUBLIC_FIREBASE_API_KEY is not set",
      },
    };
  }

  let attempts = 0;
  for (;;) {
    attempts += 1;
    const failure = await attemptOnce(email, site, apiKey);
    if (!failure) return { ok: true, attempts };
    if (failure.kind !== "transient" || attempts > RETRY_DELAYS_MS.length) {
      return { ok: false, failure, attempts };
    }
    await sleep(RETRY_DELAYS_MS[attempts - 1]);
  }
}

/* ---- Cooldown: stop hammering Firebase after a failure retrying cannot fix ---- */

export async function getActiveBlock(): Promise<{
  kind: "quota" | "config";
  retryAfterSeconds: number;
} | null> {
  try {
    const snap = await getDb().collection(BLOCK_DOC[0]).doc(BLOCK_DOC[1]).get();
    const data = snap.data();
    const until = Number(data?.until ?? 0);
    const now = Date.now();
    if (!snap.exists || until <= now) return null;
    return {
      kind: data?.kind === "quota" ? "quota" : "config",
      retryAfterSeconds: Math.max(1, Math.ceil((until - now) / 1000)),
    };
  } catch {
    return null;
  }
}

export async function startBlock(
  kind: "quota" | "config",
  code: string
): Promise<void> {
  try {
    await getDb()
      .collection(BLOCK_DOC[0])
      .doc(BLOCK_DOC[1])
      .set({
        kind,
        code,
        until: Date.now() + COOLDOWN_MINUTES[kind] * 60_000,
        at: Date.now(),
      });
  } catch {
    /* A failed cooldown write must never break the sign-in page. */
  }
}

/* ---- Delivery events: one line in Vercel logs + one record in Firestore ---- */

export interface DeliveryEvent {
  requestId: string;
  emailId: string;
  outcome: "firebase_accepted" | "firebase_failed" | "blocked_cooldown";
  attempts: number;
  status?: number | null;
  code?: string;
  kind?: string;
  message?: string;
}

export async function recordDeliveryEvent(event: DeliveryEvent): Promise<void> {
  const line = JSON.stringify({ event: "admin_signin_email", ...event });
  if (event.outcome === "firebase_accepted") console.log(line);
  else console.error(line);

  if (event.outcome === "blocked_cooldown") return; /* avoid log spam */
  try {
    await getDb()
      .collection("emailEvents")
      .add({ ...event, at: new Date() });
  } catch {
    /* Logging must never break sign-in. */
  }
}
