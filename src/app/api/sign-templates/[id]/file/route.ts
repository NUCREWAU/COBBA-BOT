import { requireApiUser } from "@/lib/auth/guard";
import { STORAGE_MESSAGE, createAdminClient } from "@/lib/supabase/admin";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const gate = await requireApiUser();
  if (gate.response) return gate.response;
  if (!gate.session) return new Response("Sign in first.", { status: 401 });
  const row = await gate.session.supabase.from("sign_templates").select("name, storage_path").eq("id", id).maybeSingle();
  if (!row.data?.storage_path) return new Response("Not found.", { status: 404 });
  const admin = createAdminClient();
  if (!admin) return new Response(STORAGE_MESSAGE, { status: 503 });
  const file = await admin.storage.from("documents").download(row.data.storage_path);
  if (!file.data) return new Response("Not found.", { status: 404 });
  const bytes = new Uint8Array(await file.data.arrayBuffer());
  const filename = `${(row.data.name || "document").replace(/[^\w.\-]+/g, "_").slice(0, 80)}.pdf`;
  return new Response(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
