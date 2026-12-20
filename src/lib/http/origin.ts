import { headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { tenantOrigin, type TenantDomain } from "@/lib/brand/domain";
import { outboundOrigin } from "./public-origin";

export { tenantOrigin };

export async function safeOrigin() {
  let headerList: Awaited<ReturnType<typeof headers>>;
  try {
    headerList = await headers();
  } catch {
    return outboundOrigin("");
  }
  return outboundOrigin(headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "");
}

export async function tenantLinkOrigin(supabase: SupabaseClient, tenantId: string) {
  const row = await supabase.from("tenants").select("custom_domain, domain_verified_at").eq("id", tenantId).maybeSingle();
  if (row.error || !row.data) return tenantOrigin({});
  return tenantOrigin(row.data as TenantDomain);
}
