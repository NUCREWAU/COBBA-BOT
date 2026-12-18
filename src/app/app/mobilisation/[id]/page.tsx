import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfileView } from "@/components/portal/profile";
import { requireDesk } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Profile" };
export const instant = false;

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-copy">This page is for the team.</p>;
  const full = await session.supabase
    .from("mobilisations")
    .select("id, client_name, site_name, role_name, start_on, bot_notes, consultant_name, candidates(full_name, email, phone, roster, pay_rate, recruiter, bot_notes)")
    .eq("id", id)
    .maybeSingle();
  const row = full.error
    ? (await session.supabase.from("mobilisations").select("id, client_name, site_name, role_name, start_on, candidates(full_name, email, phone)").eq("id", id).maybeSingle()).data
    : full.data;
  if (!row) notFound();
  const person = one(row.candidates as { full_name?: string; email?: string | null; phone?: string | null; roster?: string | null; pay_rate?: string | null; recruiter?: string | null; bot_notes?: string | null } | null);
  const items = await session.supabase.from("mobilisation_items").select("id").eq("mobilisation_id", id);
  const itemIds = (items.data ?? []).map((item) => item.id);
  const documents = itemIds.length
    ? await session.supabase.from("documents").select("id, file_name, check_status").in("mobilisation_item_id", itemIds)
    : { data: [] };
  const contacts = await session.supabase.from("contacts").select("id, at, by_name, channel, note").eq("mobilisation_id", id).order("at", { ascending: false });
  const pack = await session.supabase.from("packs").select("id, storage_path").eq("mobilisation_id", id).maybeSingle();
  const notes = text((row as { bot_notes?: string }).bot_notes) || text(person?.bot_notes);
  return (
    <ProfileView
      id={id}
      name={text(person?.full_name) || "New hire"}
      role={text(row.role_name) || "Role"}
      client={text(row.client_name) || "Client"}
      site={text(row.site_name) || "Site"}
      start={text(row.start_on)}
      phone={text(person?.phone)}
      email={text(person?.email)}
      roster={text(person?.roster)}
      pay={text(person?.pay_rate)}
      recruiter={text(person?.recruiter) || text((row as { consultant_name?: string }).consultant_name)}
      notes={notes}
      contacts={contacts.error ? [] : (contacts.data ?? []).map((item) => ({ id: item.id, at: item.at, by: item.by_name, channel: item.channel, note: item.note }))}
      documents={(documents.data ?? []).map((file) => ({ id: file.id, name: file.file_name, status: file.check_status }))}
      packId={pack.data?.storage_path ? pack.data.id : ""}
      notice={query.notice ?? ""}
    />
  );
}
