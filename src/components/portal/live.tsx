"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export function LiveDesk() {
  const router = useRouter();
  useEffect(() => {
    const scrolls = () => [...document.querySelectorAll<HTMLElement>(".scroll")].map((node) => node.scrollTop);
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      const y = window.scrollY;
      const positions = scrolls();
      router.refresh();
      window.setTimeout(() => {
        window.scrollTo(0, y);
        document.querySelectorAll<HTMLElement>(".scroll").forEach((node, index) => {
          node.scrollTop = positions[index] ?? 0;
        });
      }, 50);
    };
    const timer = window.setInterval(refresh, 5000);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    if (!isSupabaseConfigured()) {
      return () => {
        window.clearInterval(timer);
        document.removeEventListener("visibilitychange", onVisible);
      };
    }
    const supabase = createClient();
    const channel = supabase
      .channel("portal-desk")
      .on("postgres_changes", { event: "*", schema: "public", table: "mobilisation_items" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "mobilisations" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "mobilisation_events" }, refresh)
      .subscribe();
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, [router]);
  return null;
}
