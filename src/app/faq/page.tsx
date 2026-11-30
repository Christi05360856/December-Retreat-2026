import "@/components/home/home.css";
import type { Metadata } from "next";
import {
  FaqSection,
  RegisterBand,
  SiteFooter,
} from "@/components/home/HomeSections";
import { PageHeader } from "@/components/home/PageHeader";
import { SiteHeader } from "@/components/home/SiteHeader";
import { EVENT } from "@/lib/constants";

export const metadata: Metadata = {
  title: `FAQ | ${EVENT.title}`,
};

export default function FaqPage() {
  return (
    <>
      <SiteHeader current="faq" />
      <main id="main">
        <PageHeader
          title="Frequently asked questions"
          subtitle="Registration, attendance and event information"
        />
        <FaqSection />
        <RegisterBand />
      </main>
      <SiteFooter />
    </>
  );
}
