"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export function LiveDesk() {
  const router = useRouter();
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    const channel = supabase
      .channel("portal-desk")
      .on("postgres_changes", { event: "*", schema: "public", table: "mobilisation_items" }, () => router.refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "mobilisations" }, () => router.refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "mobilisation_events" }, () => router.refresh())
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [router]);
  return null;
}
