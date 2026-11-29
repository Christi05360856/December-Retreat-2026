import "@/components/home/home.css";
import { Hero } from "@/components/home/Hero";
import {
  AboutSection,
  DetailsPreview,
  FollowSection,
  PhotoPreview,
  RegisterBand,
  SiteFooter,
} from "@/components/home/HomeSections";
import { SiteHeader } from "@/components/home/SiteHeader";

export default function HomePage() {
  return (
    <>
      <SiteHeader current="home" />
      <main id="main">
        <Hero />
        <AboutSection />
        <DetailsPreview />
        <PhotoPreview />
        <RegisterBand />
        <FollowSection />
      </main>
      <SiteFooter />
    </>
  );
}
