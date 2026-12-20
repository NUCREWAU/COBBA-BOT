import { canWriteSetup, requireApiUser } from "@/lib/auth/guard";
import { onboardingHost } from "@/lib/brand/domain";
import { registerVercelDomain } from "@/lib/brand/vercel-domain";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const gate = await requireApiUser();
  if (gate.response) return gate.response;
  if (!gate.session) return Response.json({ ok: false, message: "Sign in first." }, { status: 401 });
  if (!canWriteSetup(gate.session.profile.role)) {
    return Response.json({ ok: false, message: "An owner or admin can change this." }, { status: 403 });
  }
  let body: { root?: string };
  try {
    body = (await request.json()) as { root?: string };
  } catch {
    return Response.json({ ok: false, message: "Enter the company domain." }, { status: 400 });
  }
  const host = onboardingHost(String(body.root ?? ""));
  if (!host) return Response.json({ ok: false, message: "Enter a domain such as nucrew.com.au." }, { status: 400 });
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
  const unchanged = current.data?.custom_domain === host;
  const saved = await admin
    .from("tenants")
    .update({
      custom_domain: host,
      domain_verified_at: unchanged ? current.data?.domain_verified_at ?? null : null,
    })
    .eq("id", gate.session.profile.tenant_id)
    .select("custom_domain, domain_verified_at")
    .maybeSingle();
  if (saved.error || !saved.data) {
    const taken = saved.error?.code === "23505";
    return Response.json({ ok: false, message: taken ? "That domain is already used by another company." : "The domain could not be saved." }, { status: taken ? 409 : 500 });
  }
  await registerVercelDomain(host);
  return Response.json({
    ok: true,
    customDomain: saved.data.custom_domain,
    verifiedAt: saved.data.domain_verified_at,
  });
}
