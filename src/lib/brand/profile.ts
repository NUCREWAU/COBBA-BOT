import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { profileChecks } from "./profile-checks";

export { profileChecks };

export type BusinessProfile = {
  ready: boolean;
  name: string;
  logoPath: string | null;
  address: string;
  abn: string;
  acn: string;
  phone: string;
  packEmail: string;
  setupCompletedAt: string | null;
  complete: boolean;
  checks: {
    logo: boolean;
    name: boolean;
    address: boolean;
    abn: boolean;
    acn: boolean;
    phone: boolean;
    packEmail: boolean;
  };
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function loadBusinessProfile(supabase: SupabaseClient, tenantId: string): Promise<BusinessProfile> {
  const full = await supabase
    .from("tenants")
    .select("name, logo_path, business_address, abn, acn, phone, pack_email, setup_completed_at")
    .eq("id", tenantId)
    .maybeSingle();
  if (!full.error && full.data) {
    const name = text(full.data.name);
    const logoPath = text(full.data.logo_path) || null;
    const address = text(full.data.business_address);
    const abn = text(full.data.abn);
    const acn = text(full.data.acn);
    const phone = text(full.data.phone);
    const packEmail = text(full.data.pack_email);
    const setupCompletedAt = text(full.data.setup_completed_at) || null;
    const judged = profileChecks({ name, logoPath, address, abn, acn, phone, packEmail });
    return {
      ready: true,
      name,
      logoPath,
      address,
      abn,
      acn,
      phone,
      packEmail,
      setupCompletedAt,
      checks: judged.checks,
      complete: Boolean(setupCompletedAt) || judged.complete,
    };
  }
  const basic = await supabase.from("tenants").select("name, logo_path").eq("id", tenantId).maybeSingle();
  const name = text(basic.data?.name);
  const logoPath = text(basic.data?.logo_path) || null;
  const judged = profileChecks({ name, logoPath, address: "", abn: "", acn: "", phone: "", packEmail: "" });
  return {
    ready: !full.error,
    name,
    logoPath,
    address: "",
    abn: "",
    acn: "",
    phone: "",
    packEmail: "",
    setupCompletedAt: null,
    checks: judged.checks,
    complete: false,
  };
}

export async function tenantPackEmail(supabase: SupabaseClient, tenantId: string) {
  const row = await supabase.from("tenants").select("pack_email").eq("id", tenantId).maybeSingle();
  if (row.error) return "";
  return text(row.data?.pack_email);
}

export async function tenantCompanyName(supabase: SupabaseClient, tenantId: string) {
  const row = await supabase.from("tenants").select("name").eq("id", tenantId).maybeSingle();
  return text(row.data?.name);
}
