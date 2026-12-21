"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { comingSoonEnabled } from "@/lib/coming-soon";

export function ScrollLasers() {
  const pathname = usePathname();
  const calm = comingSoonEnabled() || pathname.startsWith("/app") || pathname.startsWith("/portal") || pathname.startsWith("/i/") || pathname.startsWith("/track") || pathname.startsWith("/onboarding") || pathname.startsWith("/onboard") || pathname.startsWith("/reference") || pathname.startsWith("/sign-in") || pathname.startsWith("/reset-password");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (calm) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    let frame = 0;
    const onScroll = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        setProgress(Math.min(1, Math.max(0, window.scrollY / max)));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [calm]);

  if (calm) return null;
  return (
    <div className={calm ? "scroll-lasers is-calm" : "scroll-lasers"} aria-hidden="true" style={{ ["--scroll" as string]: String(progress) }}>
      <span className="laser laser-a" />
      <span className="laser laser-b" />
      <span className="laser laser-c" />
    </div>
  );
}
