import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { masterPlan } from "./compose";
import { defaultSections, parseMaster, type FormSection } from "./master";

export async function loadMaster(supabase: SupabaseClient, tenantId: string): Promise<FormSection[]> {
  const row = await supabase.from("form_masters").select("definition").eq("tenant_id", tenantId).maybeSingle();
  if (row.error || !row.data?.definition) return defaultSections();
  return parseMaster(row.data.definition) ?? defaultSections();
}

export async function attachMasterChecklist(supabase: SupabaseClient, mobilisationId: string, tenantId: string) {
  const [master, items] = await Promise.all([
    loadMaster(supabase, tenantId),
    supabase.from("mobilisation_items").select("id, title, master_key, kind").eq("mobilisation_id", mobilisationId),
  ]);
  if (items.error || !items.data) return master;
  const plan = masterPlan(
    master,
    items.data.map((item) => ({
      id: item.id,
      title: item.title,
      masterKey: item.master_key,
      kind: item.kind,
    })),
  );
  if (plan.insert.length > 0) {
    await supabase.from("mobilisation_items").insert(
      plan.insert.map((row) => ({
        tenant_id: tenantId,
        mobilisation_id: mobilisationId,
        section_label: row.sectionLabel,
        section_order: row.sectionOrder,
        item_order: row.itemOrder,
        title: row.title,
        actor: row.actor,
        requires_document: row.requiresDocument,
        kind: row.kind,
        master_key: row.masterKey,
      })),
    );
  }
  for (const row of plan.claim) {
    const patch: { master_key: string; requires_document?: boolean; actor?: "person" } = { master_key: row.masterKey };
    if (row.requiresDocument) patch.requires_document = true;
    if (row.actor) patch.actor = row.actor;
    await supabase.from("mobilisation_items").update(patch).eq("id", row.id).eq("mobilisation_id", mobilisationId);
  }
  return master;
}
