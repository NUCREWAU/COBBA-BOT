import { renderPdfPage } from "@/lib/signing/pages";
import { linkTokenOk } from "@/lib/http/short-code";
import { STORAGE_MESSAGE, createAdminClient } from "@/lib/supabase/admin";

export async function GET(_request: Request, context: { params: Promise<{ token: string; itemId: string; index: string }> }) {
  const { token, itemId, index } = await context.params;
  if (!linkTokenOk(token)) return Response.json({ ok: false, message: "This link is not active." }, { status: 404 });
  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, message: STORAGE_MESSAGE }, { status: 503 });
  const mob = await admin.from("mobilisations").select("id").eq("access_token", token).maybeSingle();
  if (!mob.data) return Response.json({ ok: false, message: "This link is not active." }, { status: 404 });
  const item = await admin.from("mobilisation_items").select("sign_template_id").eq("id", itemId).eq("mobilisation_id", mob.data.id).maybeSingle();
  if (!item.data?.sign_template_id) return Response.json({ ok: false, message: "That document could not be found." }, { status: 404 });
  const template = await admin.from("sign_templates").select("storage_path").eq("id", item.data.sign_template_id).maybeSingle();
  if (!template.data) return Response.json({ ok: false, message: "That document could not be found." }, { status: 404 });
  const file = await admin.storage.from("documents").download(template.data.storage_path);
  if (!file.data) return Response.json({ ok: false, message: STORAGE_MESSAGE }, { status: 503 });
  const png = await renderPdfPage(new Uint8Array(await file.data.arrayBuffer()), Number(index));
  if (!png) return Response.json({ ok: false, message: "That page is not in the PDF." }, { status: 404 });
  return new Response(Buffer.from(png), { headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=60" } });
}
