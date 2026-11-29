import "@/components/home/home.css";
import type { Metadata } from "next";
import {
  FlyersSection,
  PhotosSection,
  RegisterBand,
  SiteFooter,
} from "@/components/home/HomeSections";
import { PageHeader } from "@/components/home/PageHeader";
import { SiteHeader } from "@/components/home/SiteHeader";
import { EVENT } from "@/lib/constants";

export const metadata: Metadata = {
  title: `Gallery | ${EVENT.title}`,
};

export default function GalleryPage() {
  return (
    <>
      <SiteHeader current="gallery" />
      <main id="main">
        <PageHeader
          title="Gallery"
          subtitle="Photographs and flyers from our past programmes."
        />
        <PhotosSection />
        <FlyersSection />
        <RegisterBand />
      </main>
      <SiteFooter />
    </>
  );
}
