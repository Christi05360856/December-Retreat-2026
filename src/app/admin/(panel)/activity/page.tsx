import { redirect } from "next/navigation";
import { ActivityView } from "@/components/admin/ActivityView";
import { requireAdmin } from "@/lib/admin-auth";
import { loadActivity } from "@/lib/admin-activity";

export const dynamic = "force-dynamic";

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  /* The activity history is for the owner only. */
  const admin = await requireAdmin();
  if (!admin.isOwner) redirect("/admin");

  const params = await searchParams;
  const raw = typeof params.after === "string" ? params.after : "";
  const after = /^[A-Za-z0-9]{10,40}$/.test(raw) ? raw : "";

  const page = await loadActivity(after);
  return <ActivityView page={page} after={after} />;
}
