import { SupportInbox } from "@/components/admin/SupportInbox";
import { requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function SupportPage() {
  await requireAdmin();

  return (
    <>
      <h1 className="ad-h1">Support</h1>
      <p className="ad-sub">
        Messages sent through Contact Admin. A ticket closes by itself after 12
        hours without a new message from either side, and every reply restarts
        that timer. Closed tickets stay here for reference.
      </p>
      <SupportInbox />
    </>
  );
}
