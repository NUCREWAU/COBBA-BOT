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
  "Cobba Bot finds your people, chases, checks and files every onboarding document, books medicals, sends the Mobe Pack and gets them on payroll. 24/7, 365 days of the year. It never sleeps.";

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
    title: "Cobba Bot | Workforce management. On autopilot.",
    description: comingSoonDescription,
    openGraph: {
      title: "Cobba Bot | Workforce management. On autopilot.",
      description: comingSoonDescription,
    },
    twitter: {
      card: "summary_large_image",
      title: "Cobba Bot | Workforce management. On autopilot.",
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
