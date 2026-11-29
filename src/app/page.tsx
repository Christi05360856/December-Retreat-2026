import "@/components/home/home.css";
import { Hero } from "@/components/home/Hero";
import {
  AboutSection,
  ContactSection,
  DetailsSection,
  FollowSection,
  GallerySection,
  PastProgrammesSection,
  RegisterBand,
  SiteFooter,
} from "@/components/home/HomeSections";
import { SiteHeader } from "@/components/home/SiteHeader";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <AboutSection />
        <DetailsSection />
        <PastProgrammesSection />
        <GallerySection />
        <RegisterBand />
        <FollowSection />
        <ContactSection />
      </main>
      <SiteFooter />
    </>
  );
}
