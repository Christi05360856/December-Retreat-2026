import type { Metadata } from "next";
import { CheckInView } from "@/components/admin/CheckInView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Check-in | LCDAI Admin",
  robots: { index: false, follow: false },
};

export default function CheckInPage() {
  return <CheckInView />;
}
