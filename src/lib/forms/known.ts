import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { storeFormDocument } from "./store";

export async function fileKnownReferees(admin: SupabaseClient, mobilisationId: string) {
  const mob = await admin.from("mobilisations").select("id, tenant_id, candidate_id").eq("id", mobilisationId).maybeSingle();
  if (!mob.data) return;
  const [people, referees, items] = await Promise.all([
    admin.from("candidates").select("full_name").eq("id", mob.data.candidate_id).maybeSingle(),
    admin.from("referees").select("first_name, surname, company, position_title, email, mobile").eq("candidate_id", mob.data.candidate_id).order("created_at"),
    admin.from("mobilisation_items").select("id, status, master_key").eq("mobilisation_id", mobilisationId),
  ]);
  const item = (items.data ?? []).find((row) => row.master_key === "references" && row.status !== "done");
  if (!item || (referees.data ?? []).length < 2) return;
  await storeFormDocument(admin, {
    tenantId: mob.data.tenant_id,
    itemId: item.id,
    mobilisationId,
    person: people.data?.full_name || "Candidate",
    title: "Referee details",
    lines: (referees.data ?? []).map((row) => ({
      label: "Referee",
      value: `${row.first_name} ${row.surname}, ${row.position_title}, ${row.company}`,
    })),
    files: [],
  });
}
