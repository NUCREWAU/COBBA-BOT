"use client";

import { usePathname } from "next/navigation";
import { CornerBot } from "@/components/marketing/corner-bot";
import { PointerEyes } from "@/components/marketing/pointer-eyes";
import { comingSoonEnabled } from "@/lib/coming-soon";

export function PublicChrome() {
  const pathname = usePathname();
  if (comingSoonEnabled() && !pathname.startsWith("/join")) return null;
  if (pathname.startsWith("/app") || pathname.startsWith("/track") || pathname.startsWith("/reference") || pathname.startsWith("/sign-in") || pathname.startsWith("/reset-password")) return null;
  return (
    <>
      <PointerEyes />
      <CornerBot />
    </>
  );
}
