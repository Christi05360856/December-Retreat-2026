import { TagsView } from "@/components/admin/TagsView";
import { requireAdmin } from "@/lib/admin-auth";
import { listTags } from "@/lib/workforce";

export const dynamic = "force-dynamic";

export default async function TagsPage() {
  await requireAdmin();
  const tags = await listTags();
  return <TagsView tags={tags} />;
}
