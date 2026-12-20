import type { Metadata } from "next";
import { headers } from "next/headers";
import { ComingSoonPage } from "@/components/marketing/coming-soon";
import { HomePage } from "@/components/marketing/home-page";
import { TenantHome } from "@/components/brand/tenant-home";
import { platformHost } from "@/lib/brand/domain";
import { verifiedTenantForHost } from "@/lib/brand/host-tenant";
import { comingSoonEnabled } from "@/lib/coming-soon";

export const instant = false;

const comingSoonDescription =
  "Cobba Bot runs every check, chases every document and gets your people site-ready, from offer to day one. 24/7. It never sleeps.";

async function requestHost() {
  const headerList = await headers();
  return headerList.get("x-tenant-host") ?? headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "";
}

export async function generateMetadata(): Promise<Metadata> {
  const host = await requestHost();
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
  if (!comingSoonEnabled()) return {};
  return {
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
  };
}

export default async function Page() {
  const host = await requestHost();
  if (!platformHost(host)) {
    const tenant = await verifiedTenantForHost(host);
    return <TenantHome name={tenant?.name || "Onboarding"} logo={Boolean(tenant?.logo_path)} />;
  }
  if (comingSoonEnabled()) return <ComingSoonPage />;
  return <HomePage />;
}
