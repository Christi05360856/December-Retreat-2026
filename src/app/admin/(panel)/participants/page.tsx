import { ParticipantsView } from "@/components/admin/ParticipantsView";
import { requireAdmin } from "@/lib/admin-auth";
import {
  searchParticipants,
  type ParticipantFilters,
} from "@/lib/admin-participants";
import { ASSEMBLIES, REGIONS } from "@/lib/constants";

export const dynamic = "force-dynamic";

type Params = Record<string, string | string[] | undefined>;

function pick(params: Params, key: string): string {
  const value = params[key];
  return typeof value === "string" ? value : "";
}

function oneOf(value: string, allowed: readonly string[]): string {
  return allowed.includes(value) ? value : "";
}

export default async function ParticipantsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  await requireAdmin();
  const params = await searchParams;

  /* Only known values are accepted, so nothing odd reaches the database. */
  const after = pick(params, "after");
  const filters: ParticipantFilters = {
    q: pick(params, "q").slice(0, 60),
    region: oneOf(pick(params, "region"), REGIONS),
    assembly: oneOf(pick(params, "assembly"), ASSEMBLIES.map((a) => a.name)),
    type: oneOf(pick(params, "type"), ["adult", "child"]),
    status: oneOf(pick(params, "status"), ["active", "revoked"]),
    attendeeType: oneOf(pick(params, "attendeeType"), ["member", "invitee"]),
    after: /^[A-Za-z0-9]{10,40}$/.test(after) ? after : "",
  };

  const result = await searchParticipants(filters);
  return <ParticipantsView filters={filters} result={result} />;
}
