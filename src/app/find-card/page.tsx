import "@/components/home/home.css";
import "@/components/home/findcard.css";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/home/HomeSections";
import { FindCardForm } from "@/components/home/FindCardForm";
import { PageHeader } from "@/components/home/PageHeader";
import { SiteHeader } from "@/components/home/SiteHeader";
import { EVENT } from "@/lib/constants";

export const metadata: Metadata = {
  title: `Find my card | ${EVENT.title}`,
  robots: { index: false, follow: false },
};

export default function FindCardPage() {
  return (
    <>
      <SiteHeader current="find-card" />
      <main id="main">
        <PageHeader
          title="Find my card"
          subtitle="Lost or deleted your check-in card? Get it back and download it again."
        />
        <section className="hm-section">
          <div className="hm-container">
            <FindCardForm />
            <p className="fc-note">
              Your card also shows your hostel once it has been allocated. Not
              registered yet? <Link href="/register">Register here</Link>. Need
              help? <Link href="/contact">Contact us</Link>.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
