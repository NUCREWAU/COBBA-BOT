import type { Metadata } from "next";
import { ComingSoonPage } from "@/components/marketing/coming-soon";
import { HomePage } from "@/components/marketing/home-page";
import { comingSoonEnabled } from "@/lib/coming-soon";

const comingSoonDescription =
  "Cobba Bot runs every check, chases every document and gets your people site-ready, from offer to day one. 24/7. It never sleeps.";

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
