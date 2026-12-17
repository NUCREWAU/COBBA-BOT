import { requireApiUser } from "@/lib/auth/guard";
import { renderPdfPage } from "@/lib/signing/pages";
import { STORAGE_MESSAGE, createAdminClient } from "@/lib/supabase/admin";

export async function GET(_request: Request, context: { params: Promise<{ id: string; index: string }> }) {
  const { id, index } = await context.params;
  const gate = await requireApiUser();
  if (gate.response) return gate.response;
  const row = await gate.session.supabase.from("sign_templates").select("storage_path").eq("id", id).maybeSingle();
  if (!row.data) return Response.json({ ok: false, message: "That document could not be found." }, { status: 404 });
  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, message: STORAGE_MESSAGE }, { status: 503 });
  const file = await admin.storage.from("documents").download(row.data.storage_path);
  if (!file.data) return Response.json({ ok: false, message: STORAGE_MESSAGE }, { status: 503 });
  const png = await renderPdfPage(new Uint8Array(await file.data.arrayBuffer()), Number(index));
  if (!png) return Response.json({ ok: false, message: "That page is not in the PDF." }, { status: 404 });
  return new Response(Buffer.from(png), { headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=300" } });
}
