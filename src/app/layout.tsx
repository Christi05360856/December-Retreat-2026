import type { Metadata, Viewport } from "next";
import { Dancing_Script, Inter, Oswald } from "next/font/google";
import "./globals.css";
import { EVENT } from "@/lib/constants";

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

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ),
  title: `${EVENT.title} | ${EVENT.church}`,
  description: `${EVENT.theme} (${EVENT.scripture}). ${EVENT.dateDisplay}, ${EVENT.venueName}.`,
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
      <body className="font-body antialiased">{children}</body>
    </html>
  );
}
