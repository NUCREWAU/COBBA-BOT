import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MobilisationSheet } from "@/components/app/sheet";
import { advanceMobilisation } from "@/lib/engine/run";
import { requireDesk } from "@/lib/auth/guard";
import type { ChecklistItem } from "@/lib/platform/progress";

export const metadata: Metadata = { title: "Mobilisation | Cobba Bot" };
export const instant = false;

type Mob = {
  id: string;
  client_name: string;
  site_name: string;
  role_name: string;
  start_on: string | null;
  run_state: "draft" | "running" | "paused" | "archived" | "complete";
  access_token: string | null;
  candidates: { full_name: string } | { full_name: string }[] | null;
};

export default async function MobilisationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const session = await requireDesk();
  await advanceMobilisation(session.supabase, id);
  const mob = await session.supabase
    .from("mobilisations")
    .select("id, client_name, site_name, role_name, start_on, run_state, access_token, candidates(full_name)")
    .eq("id", id)
    .maybeSingle();
  if (mob.error) return <p className="empty-state">That mobilisation could not be loaded.</p>;
  if (!mob.data) notFound();
  const row = mob.data as Mob;
  const items = await session.supabase
    .from("mobilisation_items")
    .select("id, section_label, section_order, item_order, title, actor, requires_document, kind, status, note, sent_at, viewed_at")
    .eq("mobilisation_id", id);
  const itemIds = (items.data ?? []).map((item) => item.id);
  const documents = itemIds.length
    ? await session.supabase
        .from("documents")
        .select("id, mobilisation_item_id, file_name, check_status")
        .in("mobilisation_item_id", itemIds)
    : { data: [], error: null };
  const requests = itemIds.length
    ? await session.supabase
        .from("partner_requests")
        .select("mobilisation_item_id, kind, status, detail, created_at")
        .in("mobilisation_item_id", itemIds)
    : { data: [], error: null };
  const pack = await session.supabase.from("packs").select("id").eq("mobilisation_id", id).maybeSingle();
  const staff = session.profile.role !== "candidate";
  const pass = staff
    ? await session.supabase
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
  const passNote = typeof passDetail?.note === "string" ? passDetail.note : "";
  const events = staff
    ? await session.supabase
        .from("mobilisation_events")
        .select("id, detail, created_at")
        .eq("mobilisation_id", id)
        .order("created_at", { ascending: true })
        .limit(80)
    : { data: [] };
  const referenceRows = staff
    ? await session.supabase
        .from("reference_requests")
        .select("id, referee_id, sent_at, held_at, submitted_at, token")
        .eq("mobilisation_id", id)
    : { data: [] };
  const refereeIds = (referenceRows.data ?? []).map((item) => item.referee_id);
  const refereePeople = refereeIds.length
    ? await session.supabase.from("referees").select("id, first_name, surname").in("id", refereeIds)
    : { data: [] };
  const refereeName = new Map((refereePeople.data ?? []).map((item) => [item.id, `${item.first_name} ${item.surname}`]));
  const timeline = (events.data ?? []).map((event) => ({ id: event.id, at: event.created_at, detail: event.detail }));
  const referenceList = (referenceRows.data ?? []).map((item) => ({
    id: item.id,
    name: refereeName.get(item.referee_id) || "Referee",
    state: item.submitted_at ? "Returned" : item.held_at ? "Queued until mail is connected" : item.sent_at ? "Emailed" : "Waiting",
    href: item.held_at && !item.submitted_at ? `/reference/${item.token}` : undefined,
  }));
  const candidate = Array.isArray(row.candidates) ? row.candidates[0]?.full_name : row.candidates?.full_name;
  return (
    <section>
      <p><Link href="/app/mobilisation">All mobilisations</Link></p>
      {query.notice === "check" ? <p className="form-note">That change could not be saved.</p> : null}
      <MobilisationSheet
        mobilisationId={row.id}
        person={candidate ?? "Person"}
        clientName={row.client_name}
        siteName={row.site_name}
        roleName={row.role_name}
        startOn={row.start_on}
        runState={row.run_state ?? "draft"}
        items={(items.data ?? []) as ChecklistItem[]}
        documents={documents.data ?? []}
        requests={requests.data ?? []}
        packId={pack.data?.id ?? null}
        staff={staff}
        passNote={passNote}
        timeline={timeline}
        references={referenceList}
        checklistHref={staff && row.access_token ? `/track/${row.access_token}` : ""}
      />
    </section>
  );
}
