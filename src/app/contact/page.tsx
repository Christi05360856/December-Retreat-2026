import "@/components/home/home.css";
import "@/components/support/support.css";
import type { Metadata } from "next";
import {
  ContactSection,
  FollowSection,
  SiteFooter,
} from "@/components/home/HomeSections";
import { PageHeader } from "@/components/home/PageHeader";
import { SiteHeader } from "@/components/home/SiteHeader";
import { SupportChat } from "@/components/support/SupportChat";
import { EVENT } from "@/lib/constants";

export const metadata: Metadata = {
  title: `Contact us | ${EVENT.title}`,
};

export default function ContactPage() {
  return (
    <>
      <SiteHeader current="contact" />
      <main id="main">
        <PageHeader
          title="Contact us"
          subtitle="Message the admin or call us directly."
        />
        <section className="hm-section">
          <div className="hm-container">
            <SupportChat />
          </div>
        </section>
        <ContactSection />
        <FollowSection />
      </main>
      <SiteFooter />
    </>
  );
}
