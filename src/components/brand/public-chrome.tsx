"use client";

import { usePathname } from "next/navigation";
import { CornerBot } from "@/components/marketing/corner-bot";
import { PointerEyes } from "@/components/marketing/pointer-eyes";

export function PublicChrome() {
  const pathname = usePathname();
  if (pathname.startsWith("/app") || pathname.startsWith("/track") || pathname.startsWith("/reference") || pathname.startsWith("/sign-in") || pathname.startsWith("/reset-password")) return null;
  return (
    <>
      <PointerEyes />
      <CornerBot />
    </>
  );
}
