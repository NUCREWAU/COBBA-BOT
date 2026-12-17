import type { SupabaseClient } from "@supabase/supabase-js";

export async function ensureSignRequests(supabase: SupabaseClient, mobilisationId: string) {
  const mob = await supabase.from("mobilisations").select("id, tenant_id, candidate_id").eq("id", mobilisationId).maybeSingle();
  const record = mob.data;
  if (!record) return;
  const [items, existing] = await Promise.all([
    supabase.from("mobilisation_items").select("id, sign_template_id").eq("mobilisation_id", mobilisationId),
    supabase.from("sign_requests").select("mobilisation_item_id").eq("mobilisation_id", mobilisationId),
  ]);
  const have = new Set((existing.data ?? []).map((row) => row.mobilisation_item_id));
  const rows = (items.data ?? [])
    .filter((item) => item.sign_template_id && !have.has(item.id))
    .map((item) => ({
      tenant_id: record.tenant_id,
      mobilisation_id: mobilisationId,
      mobilisation_item_id: item.id,
      sign_template_id: item.sign_template_id,
      candidate_id: record.candidate_id,
    }));
  if (rows.length === 0) return;
  await supabase.from("sign_requests").insert(rows);
}
