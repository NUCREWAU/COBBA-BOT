"use client";

import { usePathname } from "next/navigation";
import { CornerBot } from "@/components/marketing/corner-bot";
import { PointerEyes } from "@/components/marketing/pointer-eyes";
import { comingSoonEnabled } from "@/lib/coming-soon";

export function PublicChrome() {
  const pathname = usePathname();
  if (comingSoonEnabled() && !pathname.startsWith("/join")) return null;
  if (pathname.startsWith("/app") || pathname.startsWith("/portal") || pathname.startsWith("/i/") || pathname.startsWith("/track") || pathname.startsWith("/onboarding") || pathname.startsWith("/onboard") || pathname.startsWith("/reference") || pathname.startsWith("/sign-in") || pathname.startsWith("/reset-password")) return null;
  if (typeof window !== "undefined") {
    const host = window.location.hostname.toLowerCase();
    const platform = host === "localhost" || host === "127.0.0.1" || host === "cobbabot.com.au" || host.endsWith(".cobbabot.com.au") || host.endsWith(".vercel.app");
    if (!platform) return null;
  }
  return (
    <>
      <PointerEyes />
      <CornerBot />
    </>
  );
}
