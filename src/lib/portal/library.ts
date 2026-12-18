import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export type LibraryItem = {
  id: string;
  section: string;
  sectionOrder: number;
  itemOrder: number;
  title: string;
  actor: "bot" | "person";
  kind: string;
  signId: string | null;
  enabled: boolean;
  checkExpiry: boolean;
  includeInPack: boolean;
  allowNa: boolean;
};

export type LibraryTemplate = {
  id: string;
  name: string;
  clientId: string;
  siteId: string;
  roleId: string;
  client: string;
  site: string;
  role: string;
  emails: string[];
  createdAt: string;
  items: LibraryItem[];
};

export type LibraryOption = { id: string; name: string; client_id?: string };

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function named(value: { name?: string } | { name?: string }[] | null | undefined) {
  if (Array.isArray(value)) return text(value[0]?.name);
  return text(value?.name);
}

export async function loadTemplateLibrary(supabase: SupabaseClient) {
  const full = await supabase
    .from("templates")
    .select("id, name, client_id, site_id, role_id, pack_emails, created_at, clients(name), sites(name), roles(name)")
    .order("name");
  const basic = full.error
    ? await supabase.from("templates").select("id, name, client_id, site_id, role_id, clients(name), sites(name), roles(name)").order("name")
    : full;
  const rows = basic.data ?? [];
  const ids = rows.map((row) => row.id);
  const flagged = ids.length
    ? await supabase
        .from("template_items")
        .select("id, template_id, section_label, section_order, item_order, title, actor, kind, sign_template_id, enabled, check_expiry, include_in_pack, allow_na")
        .in("template_id", ids)
        .order("section_order")
        .order("item_order")
    : { data: [], error: null };
  const items = flagged.error && ids.length
    ? await supabase
        .from("template_items")
        .select("id, template_id, section_label, section_order, item_order, title, actor, kind, sign_template_id, enabled")
        .in("template_id", ids)
        .order("section_order")
        .order("item_order")
    : flagged;
  const grouped = new Map<string, LibraryItem[]>();
  for (const item of items.data ?? []) {
    const row = item as {
      id: string;
      template_id: string;
      section_label: string;
      section_order: number;
      item_order: number;
      title: string;
      actor: string;
      kind: string;
      sign_template_id: string | null;
      enabled: boolean | null;
      check_expiry?: boolean | null;
      include_in_pack?: boolean | null;
      allow_na?: boolean | null;
    };
    const list = grouped.get(row.template_id) ?? [];
    list.push({
      id: row.id,
      section: row.section_label,
      sectionOrder: row.section_order,
      itemOrder: row.item_order,
      title: row.title,
      actor: row.actor === "person" ? "person" : "bot",
      kind: row.kind,
      signId: row.sign_template_id,
      enabled: row.enabled !== false,
      checkExpiry: row.check_expiry === true,
      includeInPack: row.include_in_pack !== false,
      allowNa: row.allow_na !== false,
    });
    grouped.set(row.template_id, list);
  }
  const templates: LibraryTemplate[] = rows.map((row) => {
    const record = row as {
      id: string;
      name: string;
      client_id: string;
      site_id: string;
      role_id: string;
      pack_emails?: string[] | null;
      created_at?: string | null;
      clients: { name?: string } | { name?: string }[] | null;
      sites: { name?: string } | { name?: string }[] | null;
      roles: { name?: string } | { name?: string }[] | null;
    };
    return {
      id: record.id,
      name: record.name,
      clientId: record.client_id,
      siteId: record.site_id,
      roleId: record.role_id,
      client: named(record.clients) || "Client",
      site: named(record.sites) || "Site",
      role: named(record.roles) || record.name,
      emails: Array.isArray(record.pack_emails) ? record.pack_emails.filter((email) => typeof email === "string") : [],
      createdAt: record.created_at ?? "",
      items: grouped.get(record.id) ?? [],
    };
  });
  const [clients, sites, roles, pdfs] = await Promise.all([
    supabase.from("clients").select("id, name").order("name"),
    supabase.from("sites").select("id, name, client_id").order("name"),
    supabase.from("roles").select("id, name").order("name"),
    supabase.from("sign_templates").select("id, name").order("name"),
  ]);
  return {
    templates,
    clients: (clients.data ?? []) as LibraryOption[],
    sites: (sites.data ?? []) as LibraryOption[],
    roles: (roles.data ?? []) as LibraryOption[],
    pdfs: (pdfs.data ?? []) as LibraryOption[],
    columnsReady: !full.error,
  };
}
