import "@/components/admin/admin.css";
import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { FinishSignIn } from "@/components/admin/FinishSignIn";
import { getCurrentAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Completing sign-in | LCDAI Retreat 2026",
  robots: { index: false, follow: false },
};

export default async function AdminFinishPage() {
  if (await getCurrentAdmin()) redirect("/admin");

  return (
    <main className="ad-login">
      <div className="ad-login-card">
        <Image
          src="/images/logo.jpeg"
          alt="Living Christ Disciples Assembly International logo"
          width={72}
          height={72}
          className="ad-login-logo"
          priority
        />
        <h1 className="ad-login-title">Completing sign-in</h1>
        <FinishSignIn />
      </div>
    </main>
  );
}
