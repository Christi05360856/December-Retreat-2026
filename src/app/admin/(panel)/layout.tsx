import "@/components/admin/admin.css";
import type { Metadata } from "next";
import Link from "next/link";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin | LCDAI Retreat 2026",
  robots: { index: false, follow: false },
};

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();

  return (
    <div className="ad-shell">
      <header className="ad-topbar">
        <div className="ad-topbar-inner">
          <Link href="/admin" className="ad-brand">
            LCDAI Admin
          </Link>
          <nav aria-label="Admin" className="ad-nav">
            <Link href="/admin">Dashboard</Link>
            {admin.isOwner && <Link href="/admin/admins">Admins</Link>}
          </nav>
          <div className="ad-user">
            <span className="ad-user-email">{admin.email}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="ad-main">{children}</main>
    </div>
  );
}
