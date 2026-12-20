import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { itemTakesFile } from "@/lib/engine/plan";
import { accentOrDefault } from "./abn";
import { averageDays, clearedThisWeek, contactLabel, daysUntil, formatAuTime, inDaysLabel, mobState, pill, readiness, sectionsOf, splitName, startLabel, type PortalItem, type PortalMob } from "./present";

export type DeskCard = PortalMob & {
  pct: number;
  kind: "needs" | "working" | "ready";
  pill: string;
  left: number;
  needs: number;
  startLabel: string;
  inDays: string;
  soon: boolean;
  sections: ReturnType<typeof sectionsOf>;
  contactLine: string;
  statusLine: string;
  needLine: string;
  needAction: string;
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export async function loadPortalBrand(supabase: SupabaseClient, tenantId: string) {
  const branded = await supabase
    .from("tenants")
    .select("name, trading_name, logo_path, accent, sender_name, phone, abn, acn, business_address, street_address, locality, pack_email, pack_emails, cc_site_contact, cc_me, setup_completed_at, custom_domain, domain_verified_at")
    .eq("id", tenantId)
    .maybeSingle();
  const full = branded.error
    ? await supabase
        .from("tenants")
        .select("name, trading_name, logo_path, accent, sender_name, phone, abn, acn, business_address, street_address, locality, pack_email, pack_emails, cc_site_contact, cc_me, setup_completed_at")
        .eq("id", tenantId)
        .maybeSingle()
    : branded;
  const fallback = full.error
    ? await supabase.from("tenants").select("name, logo_path, phone, abn, acn, business_address, pack_email, setup_completed_at").eq("id", tenantId).maybeSingle()
    : null;
  const row = (full.data ?? fallback?.data ?? null) as {
    name?: string;
    trading_name?: string;
    logo_path?: string;
    accent?: string;
    sender_name?: string;
    phone?: string;
    abn?: string;
    acn?: string;
    business_address?: string;
    street_address?: string;
    locality?: string;
    pack_email?: string;
    pack_emails?: string[] | null;
    cc_site_contact?: boolean;
    cc_me?: boolean;
    custom_domain?: string | null;
    domain_verified_at?: string | null;
  } | null;
  const emails = Array.isArray(row?.pack_emails) ? row.pack_emails.filter((item) => typeof item === "string") : [];
  const packEmail = text(row?.pack_email);
  return {
    name: text(row?.name) || "Your company",
    tradingName: text(row?.trading_name),
    logo: Boolean(text(row?.logo_path)),
    accent: accentOrDefault(text(row?.accent)),
    sender: text(row?.sender_name),
    phone: text(row?.phone),
    abn: text(row?.abn),
    acn: text(row?.acn),
    street: text(row?.street_address) || text(row?.business_address),
    locality: text(row?.locality),
    emails: emails.length > 0 ? emails : packEmail ? [packEmail] : [],
    ccSite: Boolean(row?.cc_site_contact),
    ccMe: Boolean(row?.cc_me),
    customDomain: text(row?.custom_domain),
    domainVerifiedAt: text(row?.domain_verified_at) || null,
    ready: !branded.error || !full.error,
  };
}

export async function loadDesk(supabase: SupabaseClient) {
  const mobs = await supabase
    .from("mobilisations")
    .select("id, client_name, site_name, role_name, start_on, run_state, deployed_at, consultant_name, lead_name, bot_notes, candidates(full_name, phone, email), mobilisation_items(id, title, status, note, actor, kind, requires_document, section_label, section_order, item_order, enabled)")
    .neq("run_state", "archived");
  const rows = (mobs.error
    ? (await supabase
        .from("mobilisations")
        .select("id, client_name, site_name, role_name, start_on, run_state, deployed_at, candidates(full_name, phone, email), mobilisation_items(id, title, status, note, actor, kind, requires_document, section_label, section_order, item_order, enabled)")
        .neq("run_state", "archived")).data
    : mobs.data) as {
    id: string;
    client_name: string | null;
    site_name: string | null;
    role_name: string | null;
    start_on: string | null;
    run_state: string | null;
    consultant_name?: string | null;
    lead_name?: string | null;
    bot_notes?: string | null;
    candidates: { full_name: string; phone?: string | null; email?: string | null } | { full_name: string; phone?: string | null; email?: string | null }[] | null;
    mobilisation_items: {
      id: string;
      title: string;
      status: string;
      note: string | null;
      actor: string;
      kind: string;
      requires_document: boolean | null;
      section_label: string;
      section_order: number;
      item_order: number;
      enabled: boolean | null;
    }[] | null;
  }[] | null;
  const ids = (rows ?? []).map((row) => row.id);
  const events = ids.length
    ? await supabase.from("mobilisation_events").select("mobilisation_id, detail, created_at").in("mobilisation_id", ids).order("created_at", { ascending: false }).limit(400)
    : { data: [] };
  const contacts = ids.length
    ? await supabase.from("contacts").select("mobilisation_id, at, by_name, channel, note").in("mobilisation_id", ids).order("at", { ascending: false }).limit(200)
    : { data: [] as { mobilisation_id: string; at: string; by_name: string; channel: string; note: string }[], error: null };
  const contactByMob = new Map<string, { at: string; by_name: string; channel: string; note: string }>();
  let updatedAt: string | null = null;
  const seen = (value: string | null | undefined) => {
    if (value && (!updatedAt || value > updatedAt)) updatedAt = value;
  };
  for (const event of events.data ?? []) seen(event.created_at);
  for (const contact of contacts.error ? [] : (contacts.data ?? [])) {
    seen(contact.at);
    if (!contactByMob.has(contact.mobilisation_id)) contactByMob.set(contact.mobilisation_id, contact);
  }
  const cards: DeskCard[] = (rows ?? []).map((row) => {
    const person = one(row.candidates);
    const name = splitName(person?.full_name ?? "New hire");
    const items: PortalItem[] = (row.mobilisation_items ?? []).map((item) => ({
      id: item.id,
      title: item.title,
      status: item.status,
      note: item.note,
      actor: item.actor,
      section: item.section_label,
      sectionOrder: item.section_order,
      itemOrder: item.item_order,
      enabled: item.enabled !== false,
      takesFile: itemTakesFile({ kind: item.kind, requires_document: item.requires_document ?? false }),
    }));
    const mob: PortalMob = {
      id: row.id,
      first: name.first,
      last: name.last,
      phone: text(person?.phone),
      email: text(person?.email),
      notes: text(row.bot_notes),
      role: text(row.role_name) || "Role",
      client: text(row.client_name) || "Client",
      site: text(row.site_name) || "Site",
      start: text(row.start_on) || null,
      consultant: text(row.consultant_name) || "Your team",
      lead: text(row.lead_name) || "Cobba Bot",
      runState: text(row.run_state) || "draft",
      items,
      activity: (events.data ?? [])
        .filter((event) => event.mobilisation_id === row.id)
        .slice(0, 5)
        .map((event) => ({ at: event.created_at, text: event.detail })),
      contact: "",
    };
    const state = mobState(mob);
    const days = daysUntil(mob.start);
    const latest = contactByMob.get(row.id);
    const stuckItem = items.find((item) => item.enabled && item.status === "needs_you");
    const needLine = stuckItem
      ? stuckItem.note?.trim()
        ? `${stuckItem.title}: ${stuckItem.note.trim()}`
        : `${stuckItem.title} needs a look before it can be filed.`
      : "Nothing right now. Cobba Bot has it.";
    const needAction = !stuckItem ? "" : /photo|image|blur/i.test(stuckItem.note ?? "") ? "View the photo" : "Review it";
    const statusLine =
      state.kind === "needs" ? "Paused · waiting on you" : state.kind === "ready" ? "Mobilising · ready to start" : mob.runState === "draft" ? "Draft · not deployed" : "Mobilising · Cobba Bot working";
    return {
      ...mob,
      pct: readiness(items),
      kind: state.kind,
      pill: pill(state),
      left: state.left,
      needs: state.needs,
      startLabel: startLabel(mob.start),
      inDays: inDaysLabel(days),
      soon: days !== null && days >= 0 && days <= 7,
      sections: sectionsOf(items),
      contactLine: latest ? `${formatAuTime(latest.at)} · ${contactLabel(latest.by_name, latest.channel)} · ${latest.note}` : "No contact logged yet",
      statusLine,
      needLine,
      needAction,
    };
  });
  cards.sort((a, b) => {
    if (!a.start && !b.start) return a.first.localeCompare(b.first);
    if (!a.start) return 1;
    if (!b.start) return -1;
    return a.start.localeCompare(b.start);
  });
  const week = clearedThisWeek(cards.map((card) => ({ start: card.start, ready: card.kind === "ready" })));
  const doneRows = cards
    .filter((card) => card.kind === "ready")
    .map((card) => ({ start: card.start, doneOn: card.activity[0]?.at?.slice(0, 10) ?? null }));
  return {
    cards,
    week,
    average: averageDays(doneRows),
    inMobe: cards.filter((card) => card.runState === "running" || card.runState === "draft").length,
    running: cards.filter((card) => card.runState === "running").length,
    needs: cards.filter((card) => card.kind === "needs").length,
    clients: new Set(cards.map((card) => card.client)).size,
    updatedAt,
  };
}
