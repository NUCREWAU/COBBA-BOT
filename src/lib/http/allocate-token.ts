import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { shortCode } from "./short-code";

export async function allocateAccessToken(supabase: SupabaseClient) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const token = shortCode();
    const existing = await supabase.from("mobilisations").select("id").eq("access_token", token).maybeSingle();
    if (!existing.data) return token;
  }
  return shortCode();
}

export async function allocateReferenceToken(supabase: SupabaseClient) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const token = shortCode();
    const existing = await supabase.from("reference_requests").select("id").eq("token", token).maybeSingle();
    if (!existing.data) return token;
  }
  return shortCode();
}
