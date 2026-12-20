import type { Metadata } from "next";
import { ComingSoonPage } from "@/components/marketing/coming-soon";
import { HomePage } from "@/components/marketing/home-page";
import { comingSoonEnabled } from "@/lib/coming-soon";

const comingSoonDescription =
  "Cobba Bot chases, checks and files every onboarding document, books medicals and sends the Mobe Pack. 24/7, 365 days of the year. It never sleeps.";

export const metadata: Metadata = comingSoonEnabled()
  ? {
      title: "Coming Soon | Cobba Bot",
      description: comingSoonDescription,
      openGraph: {
        title: "Coming Soon | Cobba Bot",
        description: comingSoonDescription,
      },
      twitter: {
        card: "summary_large_image",
        title: "Coming Soon | Cobba Bot",
        description: comingSoonDescription,
      },
    }
  : {};

export default function Page() {
  if (comingSoonEnabled()) return <ComingSoonPage />;
  return <HomePage />;
}
