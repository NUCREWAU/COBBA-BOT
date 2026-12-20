import { logoContentType, readLogoBytes } from "@/lib/brand/logo";
import { linkTokenOk } from "@/lib/http/short-code";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  if (!linkTokenOk(token)) return new Response("Not found.", { status: 404 });
  const admin = createAdminClient();
  if (!admin) return new Response("Not found.", { status: 404 });
  const request = await admin.from("reference_requests").select("tenant_id").eq("token", token).maybeSingle();
  if (!request.data) return new Response("Not found.", { status: 404 });
  const tenant = await admin.from("tenants").select("logo_path").eq("id", request.data.tenant_id).maybeSingle();
  const path = typeof tenant.data?.logo_path === "string" ? tenant.data.logo_path : "";
  if (!path) return new Response("No logo yet.", { status: 404 });
  const bytes = await readLogoBytes(path);
  if (!bytes) return new Response("Not found.", { status: 404 });
  return new Response(bytes, {
    headers: {
      "Content-Type": logoContentType(path),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
