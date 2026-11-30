import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveAdminByEmail } from "@/lib/admin-auth";
import {
  emailId,
  getActiveBlock,
  recordDeliveryEvent,
  sendSignInLink,
  sleep,
  startBlock,
} from "@/lib/email-link";
import { allowAction, clientIp } from "@/lib/rate-limit";
import { isSameOrigin, siteUrl } from "@/lib/request-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const bodySchema = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
});

/* The same wording for every email address, so nothing is revealed. */
const UNAVAILABLE =
  "We cannot send sign-in emails right now. Please try again later, or contact the Primary Administrator.";

function fail(error: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ ok: false, error }, { status, headers });
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail("Invalid request.", 403);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Enter a valid email address.", 422);
  const email = parsed.data.email;
  const requestId = randomUUID().slice(0, 8);

  try {
    const [ipOk, emailOk] = await Promise.all([
      allowAction("link-ip", clientIp(request), 10, 900),
      allowAction("link-email", email, 5, 900),
    ]);
    if (!ipOk || !emailOk) {
      return fail(
        "Too many requests. Please wait a few minutes and try again.",
        429
      );
    }

    /* After a failure that retrying cannot fix, stop asking Firebase for a while. */
    const block = await getActiveBlock();
    if (block) {
      await recordDeliveryEvent({
        requestId,
        emailId: emailId(email),
        outcome: "blocked_cooldown",
        attempts: 0,
        kind: block.kind,
      });
      return fail(UNAVAILABLE, 503, {
        "Retry-After": String(block.retryAfterSeconds),
      });
    }

    const approved = await resolveAdminByEmail(email);

    if (!approved) {
      /* Take about as long as a real send, so timing does not give it away. */
      await sleep(350 + Math.random() * 350);
      return NextResponse.json({ ok: true });
    }

    const result = await sendSignInLink(email, siteUrl(request));

    if (result.ok) {
      await recordDeliveryEvent({
        requestId,
        emailId: emailId(email),
        outcome: "firebase_accepted",
        attempts: result.attempts,
      });
      return NextResponse.json({ ok: true });
    }

    const { failure, attempts } = result;
    await recordDeliveryEvent({
      requestId,
      emailId: emailId(email),
      outcome: "firebase_failed",
      attempts,
      status: failure.status,
      code: failure.code,
      kind: failure.kind,
      message: failure.message,
    });

    if (failure.kind === "quota" || failure.kind === "config") {
      await startBlock(failure.kind, failure.code);
    }

    /* Firebase refused only this one request: keep the generic reply. */
    if (failure.kind === "rejected") return NextResponse.json({ ok: true });

    return fail(UNAVAILABLE, 503, { "Retry-After": "60" });
  } catch (error) {
    console.error(
      JSON.stringify({
        event: "admin_signin_request_error",
        requestId,
        error: error instanceof Error ? error.name : "unknown",
      })
    );
    return fail("Something went wrong. Please try again.", 500);
  }
}
