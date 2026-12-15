import type { Metadata, Viewport } from "next";
import { Dancing_Script, Inter, Oswald } from "next/font/google";
import "./globals.css";
import { EVENT } from "@/lib/constants";
import BackgroundMusic from "@/components/BackgroundMusic";

const display = Oswald({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const body = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const script = Dancing_Script({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-script",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://december2026.vercel.app";

const title = `${EVENT.title} | ${EVENT.church}`;
const description = `${EVENT.theme} (${EVENT.scripture}). ${EVENT.dateDisplay}, ${EVENT.venueName}.`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: siteUrl,
    siteName: EVENT.title,
    title,
    description,
    images: [
      {
        url: "/images/flyer-2026.jpeg",
        width: 1080,
        height: 1350,
        alt: `${EVENT.title} — ${EVENT.theme}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/images/flyer-2026.jpeg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#6B0E1B",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${script.variable}`}
    >
      <body className="font-body antialiased">
        {children}
        <BackgroundMusic />
      </body>
    </html>
  );
}
