"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const SELECTOR = ".m-section, .m-hero, .m-close, .portal-hero, .kpi-grid, .onboard-split, .sheet, .track";

export function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nodes = [...document.querySelectorAll<HTMLElement>(SELECTOR)];
    if (reduce) {
      nodes.forEach((node) => node.classList.add("is-in"));
      return;
    }
    nodes.forEach((node) => node.setAttribute("data-reveal", ""));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) entry.target.classList.add("is-in");
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
