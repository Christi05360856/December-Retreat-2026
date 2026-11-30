import { ASSEMBLIES, REGIONS } from "@/lib/constants";
import { toIso } from "@/lib/admin-format";
import { getDb } from "@/lib/firebase-admin";
import { formatName } from "@/lib/validation";

export interface CountRow {
  label: string;
  count: number;
}

export interface AssemblyRow extends CountRow {
  region: string;
}

export interface LatestRegistration {
  groupId: string;
  guardianId: string;
  name: string;
  participantId: string;
  familyId: string | null;
  childCount: number;
  assembly: string;
  region: string;
  attendeeType: string;
}

export interface UpdatedRecord {
  id: string;
  name: string;
  participantId: string;
  updatedAt: string | null;
}

export interface DashboardStats {
  totalParticipants: number;
  adults: number;
  children: number;
  families: number;
  individuals: number;
  revoked: number;
  members: number;
  invitees: number;
  byRegion: CountRow[];
  byAssembly: AssemblyRow[];
  latest: LatestRegistration[];
  recentlyUpdated: UpdatedRecord[];
}

async function countWhere(
  collection: string,
  filters: [string, string][]
): Promise<number> {
  let query: FirebaseFirestore.Query = getDb().collection(collection);
  for (const [field, value] of filters) {
    query = query.where(field, "==", value);
  }
  const snap = await query.count().get();
  return snap.data().count;
}

async function loadLatest(): Promise<LatestRegistration[]> {
  const db = getDb();
  /* createdAt has an automatic index, so no manual index is needed. */
  const groups = await db
    .collection("groups")
    .orderBy("createdAt", "desc")
    .limit(8)
    .get();
  if (groups.empty) return [];

  const guardianRefs = groups.docs.map((g) =>
    db.collection("participants").doc(String(g.data().guardianRef))
  );
  const guardians = await db.getAll(...guardianRefs);

  return groups.docs.map((g, i): LatestRegistration => {
    const group = g.data();
    const guardian = guardians[i].data();
    const attendeeType =
      group.attendeeType === "invitee" || guardian?.attendeeType === "invitee"
        ? "invitee"
        : "member";
    return {
      groupId: g.id,
      guardianId: String(group.guardianRef ?? ""),
      name: guardian
        ? formatName(
            `${String(guardian.firstName)} ${String(guardian.lastName)}`
          )
        : "Unknown",
      participantId: guardian ? String(guardian.participantId) : "",
      familyId: group.familyId ? String(group.familyId) : null,
      childCount: Number(group.childCount ?? 0),
      assembly: String(group.assembly ?? ""),
      region: String(group.region ?? ""),
      attendeeType,
    };
  });
}

/* Only records that were edited have "updatedAt", so this lists real edits. */
async function loadRecentlyUpdated(): Promise<UpdatedRecord[]> {
  const snap = await getDb()
    .collection("participants")
    .orderBy("updatedAt", "desc")
    .limit(8)
    .get();
  return snap.docs.map((d): UpdatedRecord => {
    const p = d.data();
    return {
      id: d.id,
      name: formatName(`${String(p.firstName)} ${String(p.lastName)}`),
      participantId: String(p.participantId),
      updatedAt: toIso(p.updatedAt),
    };
  });
}

export async function loadDashboardStats(): Promise<DashboardStats> {
  const [
    totalParticipants,
    adults,
    children,
    families,
    individuals,
    revoked,
    invitees,
    byRegion,
    byAssembly,
    latest,
    recentlyUpdated,
  ] = await Promise.all([
    countWhere("participants", [["status", "active"]]),
    countWhere("participants", [
      ["status", "active"],
      ["type", "adult"],
    ]),
    countWhere("participants", [
      ["status", "active"],
      ["type", "child"],
    ]),
    countWhere("groups", [
      ["status", "active"],
      ["kind", "family"],
    ]),
    countWhere("groups", [
      ["status", "active"],
      ["kind", "individual"],
    ]),
    countWhere("participants", [["status", "revoked"]]),
    countWhere("participants", [
      ["status", "active"],
      ["attendeeType", "invitee"],
    ]),
    Promise.all(
      REGIONS.map(
        async (region): Promise<CountRow> => ({
          label: region,
          count: await countWhere("participants", [
            ["status", "active"],
            ["region", region],
          ]),
        })
      )
    ),
    Promise.all(
      ASSEMBLIES.map(
        async (assembly): Promise<AssemblyRow> => ({
          label: assembly.name,
          region: assembly.region,
          count: await countWhere("participants", [
            ["status", "active"],
            ["assembly", assembly.name],
          ]),
        })
      )
    ),
    loadLatest(),
    loadRecentlyUpdated(),
  ]);

  /* Legacy records without attendeeType are treated as members. */
  const members = Math.max(0, totalParticipants - invitees);

  return {
    totalParticipants,
    adults,
    children,
    families,
    individuals,
    revoked,
    members,
    invitees,
    byRegion,
    byAssembly,
    latest,
    recentlyUpdated,
  };
    }
