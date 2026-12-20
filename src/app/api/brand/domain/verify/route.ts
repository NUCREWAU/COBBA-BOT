import { resolveCname } from "node:dns/promises";
import { canWriteSetup, requireApiUser } from "@/lib/auth/guard";
import { cnameMatches, normaliseHost } from "@/lib/brand/domain";
import { registerVercelDomain } from "@/lib/brand/vercel-domain";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST() {
  const gate = await requireApiUser();
  if (gate.response) return gate.response;
  if (!gate.session) return Response.json({ ok: false, message: "Sign in first." }, { status: 401 });
  if (!canWriteSetup(gate.session.profile.role)) {
    return Response.json({ ok: false, message: "An owner or admin can change this." }, { status: 403 });
  }
  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, message: "Storage isn't connected yet." }, { status: 503 });
  const current = await admin
    .from("tenants")
    .select("custom_domain, domain_verified_at")
    .eq("id", gate.session.profile.tenant_id)
    .maybeSingle();
  if (current.error) {
    return Response.json({ ok: false, message: "Domain setup needs the database update." }, { status: 503 });
  }
  const host = normaliseHost(String(current.data?.custom_domain ?? ""));
  if (!host) return Response.json({ ok: false, message: "Save the onboarding domain first." }, { status: 400 });
  await registerVercelDomain(host);
  let records: string[] = [];
  try {
    records = await resolveCname(host);
  } catch {
    return Response.json({ ok: false, message: "The CNAME is not visible yet. Add the DNS record, then verify again." }, { status: 409 });
  }
  if (!cnameMatches(records)) {
    return Response.json({ ok: false, message: "The CNAME does not point at cname.vercel-dns.com yet." }, { status: 409 });
  }
  const verified = await admin
    .from("tenants")
    .update({ domain_verified_at: new Date().toISOString() })
    .eq("id", gate.session.profile.tenant_id)
    .select("custom_domain, domain_verified_at")
    .maybeSingle();
  if (verified.error || !verified.data) {
    return Response.json({ ok: false, message: "The domain could not be marked verified." }, { status: 500 });
  }
  return Response.json({
    ok: true,
    customDomain: verified.data.custom_domain,
    verifiedAt: verified.data.domain_verified_at,
  });
}
