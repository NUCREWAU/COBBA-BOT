"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { comingSoonEnabled } from "@/lib/coming-soon";

type Dot = { x: number; y: number; r: number; vx: number; vy: number; a: number };

export function AmbientField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();
  const calm = (comingSoonEnabled() && pathname === "/") || pathname.startsWith("/app") || pathname.startsWith("/portal") || pathname.startsWith("/i/") || pathname.startsWith("/track") || pathname.startsWith("/onboarding") || pathname.startsWith("/onboard") || pathname.startsWith("/reference") || pathname.startsWith("/sign-in") || pathname.startsWith("/reset-password");

  useEffect(() => {
    if (calm) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const context = canvas.getContext("2d");
    if (!context) return;
    let frame = 0;
    let dots: Dot[] = [];

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * ratio);
      canvas.height = Math.floor(window.innerHeight * ratio);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = calm ? 28 : 46;
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: Math.random() * 1.2 + 0.3,
        vx: (Math.random() - 0.5) * 0.12,
        vy: (Math.random() - 0.5) * 0.08,
        a: Math.random() * 0.35 + 0.12,
      }));
    };

    const draw = () => {
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const dot of dots) {
        if (!reduce) {
          dot.x += dot.vx;
          dot.y += dot.vy;
          if (dot.x < 0) dot.x = window.innerWidth;
          if (dot.x > window.innerWidth) dot.x = 0;
          if (dot.y < 0) dot.y = window.innerHeight;
          if (dot.y > window.innerHeight) dot.y = 0;
        }
        context.beginPath();
        context.fillStyle = `rgba(255,255,255,${calm ? dot.a * 0.72 : dot.a})`;
        context.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
        context.fill();
      }
      if (!reduce) frame = window.requestAnimationFrame(draw);
    };

    resize();
    draw();
    window.addEventListener("resize", resize);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [calm]);

  if (calm) return null;
  return <canvas ref={canvasRef} className="ambient-field" aria-hidden="true" />;
}
