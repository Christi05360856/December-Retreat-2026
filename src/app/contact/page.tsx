import "@/components/home/home.css";
import type { Metadata } from "next";
import {
  ContactSection,
  FollowSection,
  SiteFooter,
} from "@/components/home/HomeSections";
import { PageHeader } from "@/components/home/PageHeader";
import { SiteHeader } from "@/components/home/SiteHeader";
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
          subtitle="We would love to hear from you."
        />
        <ContactSection />
        <FollowSection />
      </main>
      <SiteFooter />
    </>
  );
}
