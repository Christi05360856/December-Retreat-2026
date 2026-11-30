import "@/components/home/home.css";
import type { Metadata } from "next";
import {
  DetailsSection,
  FaqSection,
  RegisterBand,
  SiteFooter,
  ThemeSection,
} from "@/components/home/HomeSections";
import { PageHeader } from "@/components/home/PageHeader";
import { SiteHeader } from "@/components/home/SiteHeader";
import { EVENT } from "@/lib/constants";

export const metadata: Metadata = {
  title: `Event details | ${EVENT.title}`,
};

export default function DetailsPage() {
  return (
    <>
      <SiteHeader current="details" />
      <main id="main">
        <PageHeader
          title="Event details"
          subtitle={`${EVENT.theme} (${EVENT.scripture})`}
        />
        <DetailsSection />
        <ThemeSection />
        <FaqSection />
        <RegisterBand />
      </main>
      <SiteFooter />
    </>
  );
}
