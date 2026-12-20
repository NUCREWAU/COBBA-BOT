import type { Metadata } from "next";
import { ComingSoonPage } from "@/components/marketing/coming-soon";
import { HomePage } from "@/components/marketing/home-page";
import { comingSoonEnabled } from "@/lib/coming-soon";

export const metadata: Metadata = comingSoonEnabled()
  ? {
      title: "Coming Soon | Cobba Bot",
      description: "Enter your email to speak with our team about signing up for Cobba Bot.",
    }
  : {};

export default function Page() {
  if (comingSoonEnabled()) return <ComingSoonPage />;
  return <HomePage />;
}
