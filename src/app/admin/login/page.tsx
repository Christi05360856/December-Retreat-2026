import "@/components/admin/admin.css";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { getCurrentAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin sign-in | LCDAI Retreat 2026",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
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
        <h1 className="ad-login-title">Admin sign-in</h1>
        <p className="ad-login-text">
          For approved retreat staff only. Enter your approved email address and
          we will send you a one-time sign-in link.
        </p>
        <LoginForm />
        <Link href="/" className="ad-login-back">
          Back to the website
        </Link>
      </div>
    </main>
  );
}
