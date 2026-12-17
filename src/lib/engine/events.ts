import type { SupabaseClient } from "@supabase/supabase-js";

export async function recordEvent(
  supabase: SupabaseClient,
  input: { tenantId: string; mobilisationId: string; kind: string; detail: string },
) {
  const detail = input.detail.replace(/[ \t]+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim().slice(0, 3800);
  if (!detail) return;
  const recent = await supabase
    .from("mobilisation_events")
    .select("detail, created_at")
    .eq("mobilisation_id", input.mobilisationId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (recent.data?.detail === detail) {
    const age = Date.now() - new Date(recent.data.created_at).getTime();
    if (age < 60 * 60 * 1000) return;
  }
  await supabase.from("mobilisation_events").insert({
    tenant_id: input.tenantId,
    mobilisation_id: input.mobilisationId,
    kind: input.kind.slice(0, 40),
    detail,
  });
}
