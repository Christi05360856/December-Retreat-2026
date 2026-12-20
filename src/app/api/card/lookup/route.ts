import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  findGroupByCardNumber,
  findGroupByNameAndPhone,
  parseCardNumber,
} from "@/lib/card-lookup";
import { allowAction, clientIp } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request-guard";
import { normalizePhone } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("id"), cardNumber: z.string().max(60) }),
  z.object({
    mode: z.literal("name"),
    name: z.string().max(120),
    phone: z.string().max(30),
  }),
]);

const NOT_FOUND =
  "We could not find a registration with those details. Check the spelling and try again, or contact us.";

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

/* Public "find my card" lookup. Strictly rate limited because it is unauthenticated. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail("Invalid request.", 403);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Please fill in the details and try again.", 422);
  const input = parsed.data;

  /* Basic format checks give friendly messages before we touch the database. */
  let subject: string;
  if (input.mode === "id") {
    const card = parseCardNumber(input.cardNumber);
    if (!card) return fail("Enter your card number, for example OKAFOR_014.", 422);
    subject = card.id;
  } else {
    const phone = normalizePhone(input.phone);
    if (!phone) return fail("Enter a valid phone number, e.g. 08012345678.", 422);
    if (input.name.trim().length < 2) return fail("Enter your full name.", 422);
    subject = phone;
  }

  try {
    const ip = clientIp(request);
    const okIp = await allowAction("card-lookup-ip", ip, 12, 600);
    const subjectKey = createHash("sha256").update(subject).digest("hex");
    const okSubject = await allowAction("card-lookup-subject", subjectKey, 10, 3600);
    if (!okIp || !okSubject) {
      return fail("Too many attempts. Please wait a few minutes and try again.", 429);
    }

    const groupId =
      input.mode === "id"
        ? await findGroupByCardNumber(input.cardNumber)
        : await findGroupByNameAndPhone(input.name, input.phone);

    if (!groupId) return fail(NOT_FOUND, 404);
    return NextResponse.json({ ok: true, groupId });
  } catch (error) {
    console.error(
      "Card lookup failed:",
      error instanceof Error ? error.message : "unknown error"
    );
    return fail("Something went wrong. Please try again.", 500);
  }
}
