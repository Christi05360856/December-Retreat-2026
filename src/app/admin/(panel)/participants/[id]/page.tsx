import { notFound } from "next/navigation";
import { ProfileView } from "@/components/admin/ProfileView";
import { requireAdmin } from "@/lib/admin-auth";
import { loadProfile } from "@/lib/admin-participants";

export const dynamic = "force-dynamic";

export default async function ParticipantProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) notFound();

  const profile = await loadProfile(id);
  if (!profile) notFound();
  return <ProfileView profile={profile} />;
}
