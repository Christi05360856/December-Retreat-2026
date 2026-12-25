import { NextResponse } from "next/server";
import { CONTACTS } from "@/lib/constants";
import {
  RegistrationConflictError,
  createRegistration,
} from "@/lib/registration";
import { registrationSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request." },
      { status: 400 }
    );
  }

  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Please check the highlighted fields.",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 422 }
    );
  }

  try {
    const card = await createRegistration(parsed.data);
    return NextResponse.json({ ok: true, card });
  } catch (error) {
    if (error instanceof RegistrationConflictError) {
      const adminPhone = CONTACTS[0].display;

      if (error.code === "ALREADY_REGISTERED") {
        return NextResponse.json(
          {
            ok: false,
            code: error.code,
            error: `You are already registered with this name${parsed.data.guardian.phone ? " and phone number" : ""}. To get your registration card or to correct your details, please contact the retreat administrator on ${adminPhone}.`,
          },
          { status: 409 }
        );
      }

      return NextResponse.json(
        {
          ok: false,
          code: error.code,
          error: "Some of these children are already registered.",
          issues: error.childIndexes.map((index) => ({
            path: `children.${index}.firstName`,
            message: `This child is already registered. Remove this child to continue, or contact the retreat administrator on ${adminPhone}.`,
          })),
        },
        { status: 409 }
      );
    }

    console.error(
      "Registration failed:",
      error instanceof Error ? error.message : "unknown error"
    );
    return NextResponse.json(
      {
        ok: false,
        error: "We could not save your registration. Please try again.",
      },
      { status: 500 }
    );
  }
}
