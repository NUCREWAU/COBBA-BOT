import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Instrument_Serif, Inter, Space_Grotesk } from "next/font/google";
import { CornerBot } from "@/components/marketing/corner-bot";
import { PointerEyes } from "@/components/marketing/pointer-eyes";
import { site } from "@/lib/site";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const space = Space_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
  variable: "--font-space",
});

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  openGraph: {
    title: site.title,
    description: site.description,
    url: site.url,
    siteName: site.name,
    locale: "en_AU",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${space.variable} ${instrument.variable} h-full antialiased`}>
      <body className="min-h-full">
        {children}
        <PointerEyes />
        <CornerBot />
      </body>
    </html>
  );
}
