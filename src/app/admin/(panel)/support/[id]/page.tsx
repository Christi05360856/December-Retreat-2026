import { notFound } from "next/navigation";
import { SupportTicketView } from "@/components/admin/SupportTicketView";
import { requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function SupportTicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();

  const { id } = await params;
  /* Ticket IDs look like TKT-1A2B3C4D. Anything else is not a ticket. */
  if (!/^TKT-[0-9A-Fa-f]{8}$/.test(id)) notFound();

  return <SupportTicketView ticketId={id.toUpperCase()} />;
}
