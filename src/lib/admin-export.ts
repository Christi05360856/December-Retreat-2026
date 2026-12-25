import ExcelJS from "exceljs";
import { toIso } from "@/lib/admin-format";
import {
  formatLagosDate,
  shapeExport,
  type ExportData,
  type RawGroup,
  type RawParticipant,
} from "@/lib/admin-export-data";
import { getDb } from "@/lib/firebase-admin";
import { cleanHostel } from "@/lib/hostels";

const HEAD_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FF7A1022" },
};
const HEAD_FONT: Partial<ExcelJS.Font> = { bold: true, color: { argb: "FFFFFFFF" } };

async function loadRaw(): Promise<{
  participants: RawParticipant[];
  groups: RawGroup[];
}> {
  const db = getDb();
  const [pSnap, gSnap] = await Promise.all([
    db.collection("participants").get(),
    db.collection("groups").get(),
  ]);

  const participants = pSnap.docs.map((d): RawParticipant => {
    const p = d.data();
    return {
      id: d.id,
      participantId: String(p.participantId ?? ""),
      familyId: p.familyId ? String(p.familyId) : null,
      groupId: String(p.groupId ?? ""),
      firstName: String(p.firstName ?? ""),
      lastName: String(p.lastName ?? ""),
      phone: p.phone ? String(p.phone) : null,
      email: p.email ? String(p.email) : null,
      gender: p.gender === "male" || p.gender === "female" ? p.gender : null,
      assembly: String(p.assembly ?? ""),
      region: String(p.region ?? ""),
      attendeeType: p.attendeeType === "invitee" ? "invitee" : "member",
      dobMonth: p.dobMonth ? Number(p.dobMonth) : null,
      dobDay: p.dobDay ? Number(p.dobDay) : null,
      type: p.type === "child" ? "child" : "adult",
      status: String(p.status ?? "active"),
      guardianRef: p.guardianRef ? String(p.guardianRef) : null,
      sequence: Number(p.sequence ?? 0),
      createdAt: toIso(p.createdAt),
    };
  });

  const groups = gSnap.docs.map((d): RawGroup => {
    const g = d.data();
    return {
      id: d.id,
      familyId: g.familyId ? String(g.familyId) : null,
      kind: String(g.kind ?? "individual"),
      guardianRef: g.guardianRef ? String(g.guardianRef) : null,
      hostel: cleanHostel(g.hostel),
      assembly: String(g.assembly ?? ""),
      region: String(g.region ?? ""),
      attendeeType: g.attendeeType === "invitee" ? "invitee" : "member",
      status: String(g.status ?? "active"),
      createdAt: toIso(g.createdAt),
    };
  });

  return { participants, groups };
}

function addTable(
  workbook: ExcelJS.Workbook,
  name: string,
  columns: { header: string; width: number; text?: boolean }[],
  rows: (string | number)[][]
) {
  const sheet = workbook.addWorksheet(name);
  sheet.columns = columns.map((c) => ({ header: c.header, width: c.width }));

  /* Text columns (phone numbers) are stored as text so 0801... keeps its 0. */
  columns.forEach((c, index) => {
    if (c.text) sheet.getColumn(index + 1).numFmt = "@";
  });
  rows.forEach((row) => sheet.addRow(row));

  const head = sheet.getRow(1);
  head.font = HEAD_FONT;
  head.fill = HEAD_FILL;
  head.alignment = { vertical: "middle", wrapText: true };
  head.height = 22;

  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: columns.length },
  };
}

function addSummary(workbook: ExcelJS.Workbook, data: ExportData) {
  const s = data.summary;
  const sheet = workbook.addWorksheet("Registration Summary");
  sheet.columns = [{ width: 44 }, { width: 18 }, { width: 22 }];

  const title = sheet.addRow(["LCDAI National December Retreat 2026: Registration Summary"]);
  title.font = { bold: true, size: 14 };
  sheet.addRow(["Exported on (Lagos time)", s.exportedAt]);
  sheet.addRow([]);

  const section = (heading: string, cols: string[]) => {
    const row = sheet.addRow([heading, ...cols]);
    row.font = HEAD_FONT;
    row.fill = HEAD_FILL;
  };
  const total = (label: string, value: number, extra = "") => {
    const row = sheet.addRow([label, extra, value]);
    row.font = { bold: true };
  };

  section("Totals (active registrations only)", ["", "Count"]);
  const line = (label: string, value: number) =>
    sheet.addRow([label, "", value]);
  line("Total active participants", s.totalActive);
  line("Adults / guardians", s.adults);
  line("Children", s.children);
  line("Members", s.members);
  line("Invitees", s.invitees);
  line("Family groups (guardian with children)", s.familyGroups);
  line("Individual registrations (no children)", s.individuals);
  line("Revoked participants (not counted above)", s.revoked);
  sheet.addRow([]);

  section("Region", ["", "Active participants"]);
  s.byRegion.forEach((r) => sheet.addRow([r.label, "", r.count]));
  total("All regions", s.byRegion.reduce((n, r) => n + r.count, 0));
  sheet.addRow([]);

  section("Assembly", ["Region", "Active participants"]);
  s.byAssembly.forEach((a) => sheet.addRow([a.label, a.region, a.count]));
  total("All assemblies", s.byAssembly.reduce((n, a) => n + a.count, 0));
}

export async function buildRegistrationWorkbook(): Promise<{
  buffer: Buffer;
  summary: ExportData["summary"];
  rowCount: number;
}> {
  const { participants, groups } = await loadRaw();
  const exportedAt = new Date().toISOString();
  const data = shapeExport(participants, groups, exportedAt);

  /* Show the timestamp in Lagos time. */
  data.summary.exportedAt =
    formatLagosDate(exportedAt) +
    ", " +
    new Date(exportedAt).toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Lagos",
    });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "LCDAI Retreat 2026";
  workbook.created = new Date();

  addSummary(workbook, data);

  addTable(
    workbook,
    "All Participants",
    [
      { header: "Participant ID", width: 18 },
      { header: "Family ID", width: 18 },
      { header: "First name", width: 18 },
      { header: "Last name", width: 18 },
      { header: "Phone", width: 16, text: true },
      { header: "Email", width: 28 },
      { header: "Member / Invitee", width: 14 },
      { header: "Assembly", width: 22 },
      { header: "Region", width: 12 },
      { header: "DOB month", width: 12 },
      { header: "DOB day", width: 9 },
      { header: "Participant type", width: 18 },
      { header: "Guardian name", width: 26 },
      { header: "Registration date", width: 16 },
      { header: "Registration status", width: 18 },
      { header: "Gender", width: 10 },
      { header: "Hostel", width: 10 },
    ],
    data.participants
  );

  addTable(
    workbook,
    "Family Registrations",
    [
      { header: "Family ID", width: 18 },
      { header: "Guardian name", width: 26 },
      { header: "Guardian phone", width: 16, text: true },
      { header: "Number of children", width: 12 },
      { header: "Member / Invitee", width: 14 },
      { header: "Assembly", width: 22 },
      { header: "Region", width: 12 },
      { header: "Registration date", width: 16 },
      { header: "Status", width: 12 },
      { header: "Guardian gender", width: 14 },
      { header: "Hostel", width: 10 },
    ],
    data.families
  );

  addTable(
    workbook,
    "Children",
    [
      { header: "Participant ID", width: 18 },
      { header: "Family ID", width: 18 },
      { header: "First name", width: 18 },
      { header: "Last name", width: 18 },
      { header: "DOB month", width: 12 },
      { header: "DOB day", width: 9 },
      { header: "Guardian name", width: 26 },
      { header: "Member / Invitee", width: 14 },
      { header: "Assembly", width: 22 },
      { header: "Region", width: 12 },
      { header: "Hostel", width: 10 },
    ],
    data.children
  );

  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  return { buffer, summary: data.summary, rowCount: data.participants.length };
    }
