"use client";

import { useEffect } from "react";

export function PointerEyes() {
  useEffect(() => {
    const onMove = (event: MouseEvent) => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const dx = Math.max(-8, Math.min(8, (event.clientX - width * 0.78) / 40));
      const dy = Math.max(-8, Math.min(8, (event.clientY - height * 0.45) / 40));
      document.querySelectorAll<HTMLElement>('[data-eye="L"]').forEach((eye) => {
        eye.style.left = `${22 + dx}px`;
        eye.style.top = `${23 + dy}px`;
      });
      document.querySelectorAll<HTMLElement>('[data-eye="R"]').forEach((eye) => {
        eye.style.left = `${74 + dx}px`;
        eye.style.top = `${23 + dy}px`;
      });
      const bx = Math.max(-5, Math.min(4, Math.round((event.clientX / width - 0.92) * 14)));
      const by = Math.max(-5, Math.min(4, Math.round((event.clientY / height - 0.9) * 12)));
      document.querySelectorAll('[data-beye="L"]').forEach((eye) => {
        eye.setAttribute("x", String(25 + bx));
        eye.setAttribute("y", String(33 + by));
      });
      document.querySelectorAll('[data-beye="R"]').forEach((eye) => {
        eye.setAttribute("x", String(46 + bx));
        eye.setAttribute("y", String(33 + by));
      });
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);
  return null;
}
