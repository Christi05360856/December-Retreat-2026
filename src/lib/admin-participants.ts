import { FieldPath } from "firebase-admin/firestore";
import { getDb } from "@/lib/firebase-admin";
import { toIso } from "@/lib/admin-format";
import { cleanHostel } from "@/lib/hostels";
import { formatName } from "@/lib/validation";

export const PAGE_SIZE = 25;

export interface ParticipantFilters {
  q: string;
  region: string;
  assembly: string;
  type: string;
  status: string;
  attendeeType: string;
  after: string;
}

export interface ParticipantRow {
  id: string;
  participantId: string;
  familyId: string | null;
  firstName: string;
  lastName: string;
  phone: string | null;
  assembly: string;
  region: string;
  type: string;
  status: string;
  attendeeType: string;
}

export interface SearchResult {
  rows: ParticipantRow[];
  nextCursor: string | null;
  tooShort: boolean;
}

const FAMILY_ID = /_FAM-\d+$/i;

function resolveAttendeeType(p: FirebaseFirestore.DocumentData): string {
  const raw = p.attendeeType;
  if (raw === "invitee") return "invitee";
  return "member";
}

function toRow(d: FirebaseFirestore.QueryDocumentSnapshot): ParticipantRow {
  const p = d.data();
  return {
    id: d.id,
    participantId: String(p.participantId ?? ""),
    familyId: p.familyId ? String(p.familyId) : null,
    firstName: String(p.firstName ?? ""),
    lastName: String(p.lastName ?? ""),
    phone: p.phone ? String(p.phone) : null,
    assembly: String(p.assembly ?? ""),
    region: String(p.region ?? ""),
    type: String(p.type ?? ""),
    status: String(p.status ?? "active"),
    attendeeType: resolveAttendeeType(p),
  };
}

/* Turns what the admin typed into search words, the same way records are indexed. */
function searchWords(q: string): string[] {
  if (/^[\d+\s().-]+$/.test(q)) {
    const digits = q.replace(/\D/g, "");
    return digits.length >= 2 ? [digits.slice(0, 24)] : [];
  }
  return q
    .toLowerCase()
    .split(/[\s'’.]+/)
    .flatMap((w) => (w.includes("_") ? [w] : w.split("-")))
    .map((w) => w.replace(/[^\p{L}\p{N}_-]/gu, "").slice(0, 24))
    .filter((w) => w.length >= 2);
}

/*
  Server-side search with paging. The database query uses only ONE search
  condition (a name/ID/phone word, or a family ID), so no manual index is
  needed. Region, assembly, type and status are applied to those results.
*/
export async function searchParticipants(
  f: ParticipantFilters
): Promise<SearchResult> {
  let base: FirebaseFirestore.Query = getDb().collection("participants");
  const q = f.q.trim();
  let mode: "none" | "search" = "none";
  let extraWords: string[] = [];

  if (q && FAMILY_ID.test(q)) {
    base = base.where("familyId", "==", q.toUpperCase());
    mode = "search";
  } else if (q) {
    const words = searchWords(q).sort((a, b) => b.length - a.length);
    if (words.length === 0) return { rows: [], nextCursor: null, tooShort: true };
    base = base.where("searchTokens", "array-contains", words[0]);
    extraWords = words.slice(1);
    mode = "search";
  }

  const filters: [string, string][] = [
    ["region", f.region],
    ["assembly", f.assembly],
    ["type", f.type],
    ["status", f.status],
  ];
  /* attendeeType "member" must treat missing field as member (legacy records). */
  const attendeeFilter = f.attendeeType;
  if (attendeeFilter === "invitee") {
    filters.push(["attendeeType", "invitee"]);
  }
  const active = filters.filter(([, value]) => value);
  const memberInMemory = attendeeFilter === "member";

  /* With no search word, the filters can go straight into the query. */
  if (mode === "none" && !memberInMemory) {
    for (const [field, value] of active) base = base.where(field, "==", value);
  }
  const checkInMemory = mode === "search" || memberInMemory;
  const needsScan = checkInMemory || extraWords.length > 0;

  base = base.orderBy(FieldPath.documentId());
  const batchSize = needsScan ? 100 : PAGE_SIZE + 1;

  const rows: ParticipantRow[] = [];
  let cursor: string | null = f.after || null;
  let exhausted = false;

  for (let round = 0; round < 10 && rows.length <= PAGE_SIZE; round++) {
    let query = base.limit(batchSize);
    if (cursor) query = query.startAfter(cursor);
    const snap = await query.get();

    for (const d of snap.docs) {
      const data = d.data();
      const tokens: string[] = Array.isArray(data.searchTokens)
        ? data.searchTokens
        : [];
      const passesFilters =
        !checkInMemory ||
        active.every(([field, value]) => String(data[field]) === value);
      const passesMember =
        !memberInMemory || resolveAttendeeType(data) === "member";
      const passes =
        extraWords.every((w) => tokens.includes(w)) &&
        passesFilters &&
        passesMember;
      if (passes) rows.push(toRow(d));
      if (rows.length > PAGE_SIZE) break;
    }

    if (snap.docs.length < batchSize) {
      exhausted = true;
      break;
    }
    cursor = snap.docs[snap.docs.length - 1].id;
  }

  if (rows.length > PAGE_SIZE) {
    const page = rows.slice(0, PAGE_SIZE);
    return { rows: page, nextCursor: page[PAGE_SIZE - 1].id, tooShort: false };
  }
  /* Scanned a lot without filling a page: let the admin continue from here. */
  return {
    rows,
    nextCursor: exhausted ? null : cursor,
    tooShort: false,
  };
}

/* ---------- One participant's profile ---------- */

export interface PersonLink {
  id: string;
  participantId: string;
  name: string;
  status: string;
  groupStatus: string;
  checkedIn: boolean;
  checkedInAt: string | null;
  checkedInBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  guardian: PersonLink | null;
  children: PersonLink[];
}

export interface Profile {
  id: string;
  participantId: string;
  familyId: string | null;
  groupId: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string | null;
  gender: string | null;
  hostel: string | null;
  assembly: string;
  region: string;
  attendeeType: string;
  dobMonth: number;
  dobDay: number;
  type: "adult" | "child";
  status: string;
  groupStatus: string;
  createdAt: string | null;
  updatedAt: string | null;
  guardian: PersonLink | null;
  children: PersonLink[];
}

function toLink(id: string, p: FirebaseFirestore.DocumentData): PersonLink {
  return {
    id,
    participantId: String(p.participantId ?? ""),
    name: formatName(
      `${String(p.firstName ?? "")} ${String(p.lastName ?? "")}`.trim()
    ),
    status: String(p.status ?? "active"),
  };
}

export async function loadProfile(id: string): Promise<Profile | null> {
  const db = getDb();
  const snap = await db.collection("participants").doc(id).get();
  const p = snap.data();
  if (!snap.exists || !p) return null;

  const groupId = String(p.groupId);
  const type = p.type === "child" ? "child" : "adult";

  const [groupSnap, guardianSnap, childrenSnap] = await Promise.all([
    db.collection("groups").doc(groupId).get(),
    type === "child" && p.guardianRef
      ? db.collection("participants").doc(String(p.guardianRef)).get()
      : Promise.resolve(null),
    type === "adult"
      ? db.collection("participants").where("groupId", "==", groupId).get()
      : Promise.resolve(null),
  ]);

  const guardianData = guardianSnap?.data();
  const children = (childrenSnap?.docs ?? [])
    .filter((d) => d.id !== id)
    .sort((a, b) => Number(a.data().sequence) - Number(b.data().sequence))
    .map((d) => toLink(d.id, d.data()));

  return {
    id,
    participantId: String(p.participantId ?? ""),
    familyId: p.familyId ? String(p.familyId) : null,
    groupId,
    firstName: String(p.firstName ?? ""),
    lastName: String(p.lastName ?? ""),
    phone: p.phone ? String(p.phone) : null,
    email: p.email ? String(p.email) : null,
    gender: p.gender === "male" || p.gender === "female" ? p.gender : null,
    hostel: cleanHostel(groupSnap.data()?.hostel),
    assembly: String(p.assembly ?? ""),
    region: String(p.region ?? ""),
    attendeeType: resolveAttendeeType(p),
    dobMonth: Number(p.dobMonth),
    dobDay: Number(p.dobDay),
    type,
    status: String(p.status ?? "active"),
    groupStatus: String(groupSnap.data()?.status ?? "active"),
    checkedIn: Boolean(p.checkedIn),
    checkedInAt: toIso(p.checkedInAt),
    checkedInBy: p.checkedInBy ? String(p.checkedInBy) : null,
    createdAt: toIso(p.createdAt),
    updatedAt: toIso(p.updatedAt),
    guardian: guardianData && guardianSnap ? toLink(guardianSnap.id, guardianData) : null,
    children,
  };
}
