import { normaliseHost, platformHost } from "./domain";

export type HostTenant = {
  id: string;
  name: string;
  logo_path: string | null;
};

export async function verifiedTenantForHost(hostHeader: string): Promise<HostTenant | null> {
  const host = normaliseHost(hostHeader);
  if (!host || platformHost(host)) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") ?? "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!url || !key || key.includes("your-service")) return null;
  try {
    const response = await fetch(
      `${url}/rest/v1/tenants?custom_domain=eq.${encodeURIComponent(host)}&domain_verified_at=not.is.null&select=id,name,logo_path`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        cache: "no-store",
      },
    );
    if (!response.ok) return null;
    const rows = (await response.json()) as HostTenant[];
    return rows[0] ?? null;
  } catch {
    return null;
  }
}
