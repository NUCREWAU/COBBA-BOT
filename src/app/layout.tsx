import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Instrument_Serif, Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { AmbientField } from "@/components/brand/ambient-field";
import { PublicChromeGate } from "@/components/brand/public-chrome-gate";
import { ScrollLasers } from "@/components/brand/scroll-lasers";
import { ScrollReveal } from "@/components/brand/scroll-reveal";
import { headers } from "next/headers";
import { platformHost } from "@/lib/brand/domain";
import { verifiedTenantForHost } from "@/lib/brand/host-tenant";
import { site } from "@/lib/site";
import "./globals.css";

export const instant = false;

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

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
});

export async function generateMetadata(): Promise<Metadata> {
  const headerList = await headers();
  const host = headerList.get("x-tenant-host") ?? headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "";
  if (!platformHost(host)) {
    const tenant = await verifiedTenantForHost(host);
    const title = tenant?.name || "Onboarding";
    return {
      title,
      description: title,
      applicationName: title,
      icons: tenant?.logo_path ? { icon: "/api/brand/host-logo" } : { icon: "/window.svg" },
      openGraph: { title, description: title, siteName: title, images: [] },
      twitter: { title, description: title, images: [] },
    };
  }
  return {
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
    twitter: {
      card: "summary_large_image",
      title: site.title,
      description: site.description,
    },
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-AU" className={`${inter.variable} ${space.variable} ${instrument.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <AmbientField />
        <ScrollLasers />
        <ScrollReveal />
        {children}
        <PublicChromeGate />
      </body>
    </html>
  );
}
