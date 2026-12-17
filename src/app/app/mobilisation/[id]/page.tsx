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
    .select("id, client_name, site_name, role_name, start_on, run_state, candidates(full_name)")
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
        staff={session.profile.role !== "candidate"}
      />
    </section>
  );
}
