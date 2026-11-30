import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { buildRegistrationWorkbook } from "@/lib/admin-export";
import { writeAudit } from "@/lib/audit";
import { allowAction } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

/*
  Excel export of all registrations. Any approved admin may download it.
  The file is built here on the server from the live database, and every
  download is written to the activity history BEFORE the file is sent.
*/
export async function GET(request: Request) {
  /* Only links on this site (or the address bar) may start a download. */
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return fail("Invalid request.", 403);
  }

  const admin = await getCurrentAdmin();
  if (!admin) return fail("Please sign in again.", 401);

  try {
    if (!(await allowAction("export", admin.uid, 10, 900))) {
      return fail("Too many downloads. Please wait a few minutes.", 429);
    }

    const { buffer, summary, rowCount } = await buildRegistrationWorkbook();

    await writeAudit({
      adminEmail: admin.email,
      adminUid: admin.uid,
      action: "export.participants",
      targetType: "export",
      targetId: "registrations.xlsx",
      summary: `Downloaded the Excel export (${rowCount} records)`,
      after: {
        totalActive: summary.totalActive,
        adults: summary.adults,
        children: summary.children,
        revoked: summary.revoked,
      },
    });

    const day = new Date().toLocaleDateString("en-CA", {
      timeZone: "Africa/Lagos",
    });
    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="LCDAI-Retreat-2026-registrations-${day}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error(
      "Export failed:",
      error instanceof Error ? error.message : "unknown error"
    );
    return fail("We could not create the export. Please try again.", 500);
  }
}
