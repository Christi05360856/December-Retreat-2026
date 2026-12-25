import { ASSEMBLIES, REGIONS } from "@/lib/constants";
import { MONTHS } from "@/lib/dates";
import { genderLabel } from "@/lib/gender";
import { formatName } from "@/lib/names";
import { formatPhoneLocal } from "@/lib/validation";

/* Plain records, already read from the database. */
export interface RawParticipant {
  id: string;
  participantId: string;
  familyId: string | null;
  groupId: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string | null;
  gender: string | null;
  assembly: string;
  region: string;
  attendeeType: string;
  dobMonth: number | null;
  dobDay: number | null;
  type: "adult" | "child";
  status: string;
  guardianRef: string | null;
  sequence: number;
  createdAt: string | null;
}

export interface RawGroup {
  id: string;
  familyId: string | null;
  kind: string;
  guardianRef: string | null;
  hostel: string | null;
  assembly: string;
  region: string;
  attendeeType: string;
  status: string;
  createdAt: string | null;
}

export interface ExportData {
  summary: {
    exportedAt: string;
    totalActive: number;
    adults: number;
    children: number;
    familyGroups: number;
    individuals: number;
    revoked: number;
    members: number;
    invitees: number;
    byRegion: { label: string; count: number }[];
    byAssembly: { label: string; region: string; count: number }[];
  };
  participants: (string | number)[][];
  families: (string | number)[][];
  children: (string | number)[][];
}

function monthName(month: number | null): string {
  return month ? (MONTHS[month - 1] ?? "") : "";
}

function fullName(p: { firstName: string; lastName: string } | undefined): string {
  return p ? formatName(`${p.firstName} ${p.lastName}`.trim()) : "";
}

export function formatLagosDate(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  });
}

function statusLabel(status: string): string {
  return status === "revoked" ? "Revoked" : "Active";
}

/*
  Turns raw records into the rows for the four sheets. All totals come from
  the same records that fill the other sheets, so the sheets always agree.
  Revoked records are listed (with their status) but never counted as active.
*/
export function shapeExport(
  participants: RawParticipant[],
  groups: RawGroup[],
  exportedAt: string
): ExportData {
  const sorted = [...participants].sort((a, b) => a.sequence - b.sequence);
  const byId = new Map(sorted.map((p) => [p.id, p]));
  const hostelOf = new Map(groups.map((g) => [g.id, g.hostel ?? ""]));
  const active = sorted.filter((p) => p.status !== "revoked");

  const invitees = active.filter((p) => p.attendeeType === "invitee").length;

  const summary: ExportData["summary"] = {
    exportedAt,
    totalActive: active.length,
    adults: active.filter((p) => p.type === "adult").length,
    children: active.filter((p) => p.type === "child").length,
    familyGroups: groups.filter(
      (g) => g.status !== "revoked" && g.kind === "family"
    ).length,
    individuals: groups.filter(
      (g) => g.status !== "revoked" && g.kind !== "family"
    ).length,
    revoked: sorted.length - active.length,
    members: active.length - invitees,
    invitees,
    byRegion: REGIONS.map((label) => ({
      label,
      count: active.filter((p) => p.region === label).length,
    })),
    byAssembly: ASSEMBLIES.map((a) => ({
      label: a.name,
      region: a.region,
      count: active.filter((p) => p.assembly === a.name).length,
    })),
  };

  /* Sheet 2: everyone, with status. */
  const participantRows = sorted.map((p) => [
    p.participantId,
    p.familyId ?? "",
    formatName(p.firstName),
    formatName(p.lastName),
    p.phone ? formatPhoneLocal(p.phone) : "",
    p.email ?? "",
    p.attendeeType === "invitee" ? "Invitee" : "Member",
    p.assembly,
    p.region,
    monthName(p.dobMonth),
    p.dobDay ?? "",
    p.type === "child" ? "Child" : "Adult / guardian",
    p.type === "child" && p.guardianRef ? fullName(byId.get(p.guardianRef)) : "",
    formatLagosDate(p.createdAt),
    statusLabel(p.status),
    p.type === "adult" ? genderLabel(p.gender) : "",
    hostelOf.get(p.groupId) ?? "",
  ]);

  /* Sheet 3: family groups. "Children" counts active children only. */
  const familyRows = groups
    .filter((g) => g.kind === "family")
    .sort((a, b) => (a.createdAt ?? "").localeCompare(b.createdAt ?? ""))
    .map((g) => {
      const guardian = g.guardianRef ? byId.get(g.guardianRef) : undefined;
      const kids = active.filter(
        (p) => p.groupId === g.id && p.type === "child"
      ).length;
      const attendee =
        g.attendeeType === "invitee" || guardian?.attendeeType === "invitee"
          ? "Invitee"
          : "Member";
      return [
        g.familyId ?? "",
        fullName(guardian),
        guardian?.phone ? formatPhoneLocal(guardian.phone) : "",
        kids,
        attendee,
        g.assembly,
        g.region,
        formatLagosDate(g.createdAt),
        statusLabel(g.status),
        genderLabel(guardian?.gender),
        g.hostel ?? "",
      ];
    });

  /* Sheet 4: active children only (this sheet has no status column). */
  const childRows = active
    .filter((p) => p.type === "child")
    .map((p) => [
      p.participantId,
      p.familyId ?? "",
      formatName(p.firstName),
      formatName(p.lastName),
      monthName(p.dobMonth),
      p.dobDay ?? "",
      p.guardianRef ? fullName(byId.get(p.guardianRef)) : "",
      p.attendeeType === "invitee" ? "Invitee" : "Member",
      p.assembly,
      p.region,
      hostelOf.get(p.groupId) ?? "",
    ]);

  return {
    summary,
    participants: participantRows,
    families: familyRows,
    children: childRows,
  };
          }
