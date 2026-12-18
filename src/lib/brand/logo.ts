import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

const BUCKET = "documents";

export function logoContentType(path: string) {
  if (path.endsWith(".png")) return "image/png";
  if (path.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

export async function readLogoBytes(path: string) {
  const admin = createAdminClient();
  if (!admin) return null;
  const stored = await admin.storage.from(BUCKET).download(path);
  if (stored.error || !stored.data) return null;
  return new Uint8Array(await stored.data.arrayBuffer());
}

export async function tenantLogo(supabase: SupabaseClient, tenantId: string) {
  const row = await supabase.from("tenants").select("name, logo_path").eq("id", tenantId).maybeSingle();
  const name = String(row.data?.name ?? "").trim();
  const path = typeof row.data?.logo_path === "string" ? row.data.logo_path : "";
  return { name, path: path || null };
}
