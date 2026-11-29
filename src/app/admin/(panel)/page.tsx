import { DashboardView } from "@/components/admin/DashboardView";
import { requireAdmin } from "@/lib/admin-auth";
import { loadDashboardStats } from "@/lib/admin-stats";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await requireAdmin();
  const stats = await loadDashboardStats();
  return <DashboardView stats={stats} />;
}
