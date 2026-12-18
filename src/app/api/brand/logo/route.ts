import { requireApiUser } from "@/lib/auth/guard";
import { logoContentType, readLogoBytes, tenantLogo } from "@/lib/brand/logo";

export async function GET() {
  const gate = await requireApiUser();
  if (gate.response) return gate.response;
  if (!gate.session) return new Response("Sign in first.", { status: 401 });
  const logo = await tenantLogo(gate.session.supabase, gate.session.profile.tenant_id);
  if (!logo.path) return new Response("No logo yet.", { status: 404 });
  const bytes = await readLogoBytes(logo.path);
  if (!bytes) return new Response("The logo could not be opened.", { status: 404 });
  return new Response(bytes, {
    headers: {
      "Content-Type": logoContentType(logo.path),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
