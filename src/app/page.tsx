import "@/components/home/home.css";
import { Hero } from "@/components/home/Hero";
import {
  AboutSection,
  GivingThemesSection,
  PhotoPreview,
  ProgrammeSection,
  RegisterBand,
  SiteFooter,
  FollowSection,
} from "@/components/home/HomeSections";
import { SiteHeader } from "@/components/home/SiteHeader";

export default function HomePage() {
  return (
    <>
      <SiteHeader current="home" />
      <main id="main">
        <Hero />
        <AboutSection />
        <ProgrammeSection />
        <GivingThemesSection />
        <PhotoPreview />
        <RegisterBand />
        <FollowSection />
      </main>
      <SiteFooter />
    </>
  );
}
