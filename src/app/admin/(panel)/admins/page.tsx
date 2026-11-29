import { redirect } from "next/navigation";
import { AdminManager } from "@/components/admin/AdminManager";
import { listAdmins, requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminsPage() {
  const admin = await requireAdmin();
  if (!admin.isOwner) redirect("/admin");

  const rows = await listAdmins();

  return (
    <>
      <h1 className="ad-h1">Admins</h1>
      <p className="ad-sub">
        Only the owner can approve, suspend or remove admins. Access changes take
        effect immediately.
      </p>
      <AdminManager rows={rows} />
    </>
  );
}
