import type { Metadata } from "next";
import { headers } from "next/headers";
import { candidateSurface, platformHost } from "@/lib/brand/domain";

export const instant = false;

async function quietNotFound() {
  const headerList = await headers();
  const host = headerList.get("x-tenant-host") ?? headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "";
  const path = headerList.get("x-request-path") ?? "";
  return !platformHost(host) || candidateSurface(path);
}

export async function generateMetadata(): Promise<Metadata> {
  if (await quietNotFound()) {
    return {
      title: "This page is not available",
      description: "Open the link from your message.",
      applicationName: "Onboarding",
      icons: { icon: "/window.svg" },
      openGraph: { title: "This page is not available", description: "Open the link from your message.", images: [] },
      twitter: { title: "This page is not available", description: "Open the link from your message.", images: [] },
    };
  }
  return {};
}

export default function NotFound() {
  return (
    <main className="track">
      <h1>This page is not available.</h1>
      <p>Open the link from your message.</p>
    </main>
  );
}
