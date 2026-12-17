"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function DeskPulse({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => router.refresh(), 8000);
    return () => window.clearInterval(timer);
  }, [active, router]);
  if (!active) return null;
  return <span className="live-dot">Live</span>;
}
