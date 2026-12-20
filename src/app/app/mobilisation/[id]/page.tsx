import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FullProfile } from "@/components/portal/full-profile";
import { requireDesk } from "@/lib/auth/guard";
import { itemTakesFile } from "@/lib/engine/plan";
import { contactLabel, formatAuDate, formatAuTime, readiness, splitName } from "@/lib/portal/present";

export const metadata: Metadata = { title: "Profile" };
export const instant = false;

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function expiryFrom(note: string) {
  const au = note.match(/\b(\d{1,2}\/\d{1,2}\/\d{4})\b/);
  if (au) return au[1];
  const iso = note.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  return iso ? formatAuDate(iso[1]) : "—";
}

export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string; tab?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-copy">This page is for the team.</p>;
  const full = await session.supabase
    .from("mobilisations")
    .select("id, client_name, site_name, role_name, start_on, run_state, bot_notes, consultant_name, lead_name, candidates(full_name, email, phone, roster, pay_rate, recruiter, bot_notes)")
    .eq("id", id)
    .maybeSingle();
  const row = full.error
    ? (await session.supabase.from("mobilisations").select("id, client_name, site_name, role_name, start_on, run_state, candidates(full_name, email, phone)").eq("id", id).maybeSingle()).data
    : full.data;
  if (!row) notFound();
  const person = one(row.candidates as { full_name?: string; email?: string | null; phone?: string | null; roster?: string | null; pay_rate?: string | null; recruiter?: string | null; bot_notes?: string | null } | null);
  const items = await session.supabase
    .from("mobilisation_items")
    .select("id, title, status, note, actor, kind, requires_document, section_label, section_order, item_order, enabled")
    .eq("mobilisation_id", id)
    .order("section_order")
    .order("item_order");
  const itemRows = items.data ?? [];
  const itemIds = itemRows.map((item) => item.id);
  const documents = itemIds.length
    ? await session.supabase.from("documents").select("id, file_name, check_status, mobilisation_item_id").in("mobilisation_item_id", itemIds)
    : { data: [] as { id: string; file_name: string; check_status: string; mobilisation_item_id: string }[] };
  const contacts = await session.supabase.from("contacts").select("id, at, by_name, channel, note").eq("mobilisation_id", id).order("at", { ascending: false });
  const events = await session.supabase.from("mobilisation_events").select("detail, created_at").eq("mobilisation_id", id).order("created_at", { ascending: false }).limit(80);
  const pack = await session.supabase.from("packs").select("id, storage_path").eq("mobilisation_id", id).maybeSingle();
  const name = splitName(text(person?.full_name) || "New hire");
  const consultant = text((row as { consultant_name?: string }).consultant_name) || text(person?.recruiter) || "Your team";
  const notes = text((row as { bot_notes?: string }).bot_notes) || text(person?.bot_notes);
  const noteByItem = new Map(itemRows.map((item) => [item.id, text(item.note)]));
  const stuck = itemRows.find((item) => item.status === "needs_you" && item.enabled !== false);
  return (
    <FullProfile
      id={id}
      first={name.first}
      last={name.last}
      pct={readiness(itemRows.map((item) => ({ status: item.status, enabled: item.enabled !== false })))}
      role={text(row.role_name) || "Role"}
      client={text(row.client_name) || "Client"}
      site={text(row.site_name) || "Site"}
      start={text(row.start_on) ? formatAuDate(text(row.start_on)) : ""}
      roster={text(person?.roster)}
      consultant={consultant}
      lead={text((row as { lead_name?: string }).lead_name) || "Cobba Bot"}
      phone={text(person?.phone)}
      email={text(person?.email)}
      pay={text(person?.pay_rate)}
      notes={notes}
      paused={text((row as { run_state?: string }).run_state) === "paused"}
      needLine={stuck ? (text(stuck.note) ? `${stuck.title}: ${text(stuck.note)}` : `${stuck.title} needs a look before it can be filed.`) : ""}
      items={itemRows.filter((item) => item.enabled !== false).map((item) => {
        const hit = (events.data ?? []).find((event) => text(event.detail).includes(item.title));
        return {
          id: item.id,
          title: item.title,
          section: item.section_label,
          status: item.status,
          note: text(item.note),
          takesFile: itemTakesFile({ kind: item.kind, requires_document: item.requires_document === true }),
          who: item.status === "queued" ? "—" : item.actor === "bot" ? "Cobba Bot" : consultant,
          when: hit ? `${formatAuDate(hit.created_at)} ${formatAuTime(hit.created_at)}` : "—",
        };
      })}
      files={(documents.data ?? []).map((file) => ({
        id: file.id,
        name: file.file_name,
        status: file.check_status,
        expiry: expiryFrom(noteByItem.get(file.mobilisation_item_id) ?? ""),
      }))}
      contacts={contacts.error ? [] : (contacts.data ?? []).map((item) => ({
        id: item.id,
        at: `${formatAuDate(item.at)} ${formatAuTime(item.at)} AWST`,
        label: contactLabel(item.by_name, item.channel),
        note: item.note,
      }))}
      packId={pack.data?.storage_path ? pack.data.id : ""}
      notice={query.notice ?? ""}
      tab={query.tab === "documents" ? "Documents" : "Overview"}
    />
  );
}
