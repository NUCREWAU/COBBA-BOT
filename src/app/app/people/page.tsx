import type { Metadata } from "next";
import Link from "next/link";
import { HireForm, type HireTemplate } from "@/components/portal/hire-form";
import { requireDesk } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "New hire" };
export const instant = false;

type Named = { name: string } | { name: string }[] | null;

function named(value: Named) {
  if (Array.isArray(value)) return value[0]?.name ?? "";
  return value?.name ?? "";
}

export default async function PeoplePage() {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-copy">This page is for the team.</p>;
  const templates = await session.supabase
    .from("templates")
    .select("id, name, clients(name), sites(name), roles(name), template_items(id, section_label, section_order)")
    .order("name");
  const rows: HireTemplate[] = (templates.data ?? []).map((template) => {
    const row = template as {
      id: string;
      name: string;
      clients: Named;
      sites: Named;
      roles: Named;
      template_items: { id: string; section_label: string; section_order: number }[] | null;
    };
    const items = row.template_items ?? [];
    const sections = new Set(items.map((item) => `${item.section_order}|${item.section_label}`));
    const place = [named(row.clients), named(row.sites), named(row.roles)].filter(Boolean).join(" · ");
    return { id: row.id, label: place || row.name, items: items.length, sections: sections.size };
  });
  if (rows.length === 0) {
    return <p className="empty-copy">Create a template first. <Link href="/app/setup?new=1">Open templates</Link></p>;
  }
  return <HireForm templates={rows} />;
}
