import { NextResponse, after } from "next/server";
import { z } from "zod";
import { resolveAdminByEmail } from "@/lib/admin-auth";
import { allowAction, clientIp } from "@/lib/rate-limit";
import { isSameOrigin, siteUrl } from "@/lib/request-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
});

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

/* Asks Firebase to email a one-time sign-in link. */
async function sendSignInLink(email: string, site: string): Promise<void> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) throw new Error("Firebase API key is missing");

  const response = await fetch(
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
    }
  );
  if (!response.ok) throw new Error(`Firebase replied ${response.status}`);
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail("Invalid request.", 403);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Enter a valid email address.", 422);
  const email = parsed.data.email;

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

    const approved = await resolveAdminByEmail(email);
    const site = siteUrl(request);

    /* Sent after the reply, so the reply looks the same for every email. */
    if (approved) {
      after(async () => {
        try {
          await sendSignInLink(email, site);
        } catch (error) {
          console.error(
            "Sign-in link failed:",
            error instanceof Error ? error.message : "unknown error"
          );
        }
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(
      "Link request failed:",
      error instanceof Error ? error.message : "unknown error"
    );
    return fail("Something went wrong. Please try again.", 500);
  }
}
