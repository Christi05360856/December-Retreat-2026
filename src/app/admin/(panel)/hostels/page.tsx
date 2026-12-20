import { HostelsView } from "@/components/admin/HostelsView";
import { requireAdmin } from "@/lib/admin-auth";
import { loadHostelOverview } from "@/lib/admin-hostels";

export const dynamic = "force-dynamic";

export default async function HostelsPage() {
  await requireAdmin();
  const overview = await loadHostelOverview();
  return <HostelsView overview={overview} />;
}
