import "server-only";

import { candidateFromRow } from "@/lib/data/candidate-row";
import type { SampleForm, SampleReference, SampleWorkspace } from "@/lib/sample/workspace";
import { createClient } from "@/lib/supabase/server";

function text(value: unknown) {
  return value == null ? "" : String(value);
}

export async function loadLiveWorkspace(): Promise<SampleWorkspace> {
  const supabase = await createClient();
  const [tenantResult, candidateResult, referenceResult, mcResult, roleResult] = await Promise.all([
    supabase.from("tenants").select("id, name, slug, pack_destination_email").limit(1).maybeSingle(),
    supabase.from("candidates").select("*").order("full_name"),
    supabase.from("reference_checks").select("*"),
    supabase.from("mc_driver_checklists").select("*"),
    supabase.from("all_role_checklists").select("*"),
  ]);
  const error = tenantResult.error || candidateResult.error || referenceResult.error || mcResult.error || roleResult.error;
  if (error) throw new Error(error.message);

  const tenant = tenantResult.data;
  const candidates = (candidateResult.data ?? []).map((row) => candidateFromRow(row as Record<string, unknown>));
  const references: SampleReference[] = (referenceResult.data ?? []).map((row) => ({
    id: text(row.id),
    candidateId: row.candidate_id ? text(row.candidate_id) : null,
    refereeFullName: text(row.referee_full_name),
    submittedAt: row.submitted_at ? text(row.submitted_at) : null,
    refereePosition: text(row.referee_position),
    company: text(row.company),
    contactNumber: text(row.contact_number),
    email: text(row.email),
    relationship: text(row.relationship_to_candidate),
    datesEmployed: text(row.dates_employed),
    wouldRehire: text(row.would_rehire),
    ratingReliability: text(row.rating_reliability),
    ratingFitness: text(row.rating_fitness),
    ratingQuality: text(row.rating_quality),
    leftOnGoodTerms: text(row.left_on_good_terms),
    declarationConfirmed: Boolean(row.declaration_confirmed),
    syncStatus: text(row.sync_status),
    archiveReason: row.archive_reason ? text(row.archive_reason) : null,
    tallyUrl: row.tally_url ? text(row.tally_url) : null,
  }));

  const mapForm = (row: Record<string, unknown>, mc: boolean): SampleForm => ({
    id: text(row.id),
    candidateId: row.candidate_id ? text(row.candidate_id) : null,
    fullName: text(row.full_name),
    submittedAt: text(row.submitted_at),
    mobile: text(row.mobile_number),
    email: text(row.email),
    whiteCardHeld: text(row.wa_white_card_held),
    driversLicence: text(mc ? row.australian_mc_licence : row.australian_drivers_licence),
    fatigue: mc ? text(row.wa_fatigue) : null,
    medical: text(mc ? row.commercial_medical : row.previous_medical),
    workingRights: text(row.working_rights),
    npcStatus: text(row.npc_status),
    shirtSize: text(row.shirt_size),
    referee1Name: text(row.referee_1_name),
    referee1Company: text(row.referee_1_company),
    referee1Mobile: text(row.referee_1_mobile),
    referee1Email: text(row.referee_1_email),
    referee2Name: text(row.referee_2_name),
    referee2Company: text(row.referee_2_company),
    referee2Mobile: text(row.referee_2_mobile),
    referee2Email: text(row.referee_2_email),
    declarationConfirmed: Boolean(row.declaration_confirmed),
    syncStatus: text(row.sync_status),
    tallyUrl: text(row.tally_url),
  });

  return {
    asOf: candidates[0] ? new Date().toISOString().slice(0, 10) : "",
    tenant: {
      id: text(tenant?.id),
      name: text(tenant?.name || "Workspace"),
      slug: text(tenant?.slug),
      packDestinationEmail: text(tenant?.pack_destination_email).toLowerCase(),
    },
    candidates,
    references,
    mcDriver: (mcResult.data ?? []).map((row) => mapForm(row as Record<string, unknown>, true)),
    allRole: (roleResult.data ?? []).map((row) => mapForm(row as Record<string, unknown>, false)),
  };
}
