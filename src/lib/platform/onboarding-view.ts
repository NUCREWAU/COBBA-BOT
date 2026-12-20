import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { percentFromStatuses, type ChecklistItem } from "@/lib/platform/progress";

export type OnboardingListRow = {
  id: string;
  client_name: string;
  site_name: string;
  role_name: string;
  start_on: string | null;
  run_state: string;
  candidates: { full_name: string } | { full_name: string }[] | null;
  mobilisation_items: { status: string; enabled?: boolean | null }[] | null;
};

export type OnboardingSheetData = {
  id: string;
  person: string;
  clientName: string;
  siteName: string;
  roleName: string;
  startOn: string | null;
  runState: "draft" | "running" | "paused" | "archived" | "complete";
  items: ChecklistItem[];
  documents: { id: string; mobilisation_item_id: string; file_name: string; check_status: string }[];
  requests: { mobilisation_item_id: string; kind: string; status: string; detail: string | null; created_at: string }[];
  packId: string | null;
  packEmail: string;
  packSent: boolean;
  passNote: string;
  timeline: { id: string; at: string; detail: string }[];
  references: { id: string; name: string; state: string; href?: string }[];
  checklistHref: string;
};

export function personName(value: OnboardingListRow["candidates"]) {
  if (Array.isArray(value)) return value[0]?.full_name ?? "Person";
  return value?.full_name ?? "Person";
}

export function sortByStart(rows: OnboardingListRow[]) {
  return [...rows].sort((a, b) => {
    if (!a.start_on && !b.start_on) return personName(a.candidates).localeCompare(personName(b.candidates));
    if (!a.start_on) return 1;
    if (!b.start_on) return -1;
    return a.start_on.localeCompare(b.start_on) || personName(a.candidates).localeCompare(personName(b.candidates));
  });
}

export function readiness(row: OnboardingListRow) {
  return percentFromStatuses((row.mobilisation_items ?? []).filter((item) => item.enabled !== false).map((item) => item.status));
}

export async function loadOnboardingList(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("mobilisations")
    .select("id, client_name, site_name, role_name, start_on, run_state, candidates(full_name), mobilisation_items(status, enabled)");
  return { rows: sortByStart((data ?? []) as OnboardingListRow[]), error };
}

export async function loadOnboardingSheet(supabase: SupabaseClient, id: string, staff: boolean): Promise<OnboardingSheetData | null> {
  const mob = await supabase
    .from("mobilisations")
    .select("id, tenant_id, client_name, site_name, role_name, start_on, run_state, access_token, pack_sent_at, candidates(full_name)")
    .eq("id", id)
    .maybeSingle();
  if (!mob.data) return null;
  const row = mob.data as {
    id: string;
    client_name: string;
    site_name: string;
    role_name: string;
    start_on: string | null;
    run_state: OnboardingSheetData["runState"];
    tenant_id: string;
    access_token: string | null;
    pack_sent_at: string | null;
    candidates: OnboardingListRow["candidates"];
  };
  const items = await supabase
    .from("mobilisation_items")
    .select("id, section_label, section_order, item_order, title, actor, requires_document, kind, status, note, sent_at, viewed_at, enabled")
    .eq("mobilisation_id", id);
  const itemIds = (items.data ?? []).map((item) => item.id);
  const documents = itemIds.length
    ? await supabase.from("documents").select("id, mobilisation_item_id, file_name, check_status").in("mobilisation_item_id", itemIds)
    : { data: [] };
  const requests = itemIds.length
    ? await supabase.from("partner_requests").select("mobilisation_item_id, kind, status, detail, created_at").in("mobilisation_item_id", itemIds)
    : { data: [] };
  const pack = await supabase.from("packs").select("id").eq("mobilisation_id", id).maybeSingle();
  const tenant = staff ? await supabase.from("tenants").select("pack_email").eq("id", row.tenant_id).maybeSingle() : { data: null, error: null };
  const packEmail = !tenant.error && typeof tenant.data?.pack_email === "string" ? tenant.data.pack_email.trim() : "";
  const pass = staff
    ? await supabase
        .from("audit_log")
        .select("detail")
        .eq("entity", "mobilisations")
        .eq("entity_id", id)
        .eq("action", "pass")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };
  const passDetail = pass.data?.detail as { note?: unknown } | null;
  const events = staff
    ? await supabase.from("mobilisation_events").select("id, detail, created_at").eq("mobilisation_id", id).order("created_at", { ascending: true }).limit(80)
    : { data: [] };
  const referenceRows = staff
    ? await supabase.from("reference_requests").select("id, referee_id, sent_at, held_at, submitted_at, token").eq("mobilisation_id", id)
    : { data: [] };
  const refereeIds = (referenceRows.data ?? []).map((item) => item.referee_id);
  const refereePeople = refereeIds.length
    ? await supabase.from("referees").select("id, first_name, surname").in("id", refereeIds)
    : { data: [] };
  const refereeName = new Map((refereePeople.data ?? []).map((item) => [item.id, `${item.first_name} ${item.surname}`]));
  return {
    id: row.id,
    person: personName(row.candidates),
    clientName: row.client_name,
    siteName: row.site_name,
    roleName: row.role_name,
    startOn: row.start_on,
    runState: row.run_state ?? "draft",
    items: (items.data ?? []) as ChecklistItem[],
    documents: documents.data ?? [],
    requests: requests.data ?? [],
    packId: pack.data?.id ?? null,
    packEmail,
    packSent: Boolean(row.pack_sent_at),
    passNote: typeof passDetail?.note === "string" ? passDetail.note : "",
    timeline: (events.data ?? []).map((event) => ({ id: event.id, at: event.created_at, detail: event.detail })),
    references: (referenceRows.data ?? []).map((item) => ({
      id: item.id,
      name: refereeName.get(item.referee_id) || "Referee",
      state: item.submitted_at ? "Returned" : item.held_at ? "Logged. Open the form here" : item.sent_at ? "Emailed" : "Waiting",
      href: item.held_at && !item.submitted_at ? `/reference/${item.token}` : undefined,
    })),
    checklistHref: staff && row.access_token ? `/onboarding/${row.access_token}` : "",
  };
}
