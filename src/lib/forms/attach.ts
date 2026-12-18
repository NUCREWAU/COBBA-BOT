import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { defaultSections, parseMaster, type FormSection } from "./master";

export async function loadMaster(supabase: SupabaseClient, tenantId: string): Promise<FormSection[]> {
  const row = await supabase.from("form_masters").select("definition").eq("tenant_id", tenantId).maybeSingle();
  if (row.error || !row.data?.definition) return defaultSections();
  return parseMaster(row.data.definition) ?? defaultSections();
}
