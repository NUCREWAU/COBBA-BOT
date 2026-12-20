import { z } from "zod";
import { previewPath, readStored } from "@/lib/documents/save";
import { linkTokenOk } from "@/lib/http/short-code";
import { STORAGE_MESSAGE, createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request, context: { params: Promise<{ token: string; documentId: string }> }) {
  const { token, documentId } = await context.params;
  if (!linkTokenOk(token) || !z.string().uuid().safeParse(documentId).success) {
    return Response.json({ ok: false, message: "That file could not be found." }, { status: 404 });
  }
  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, message: STORAGE_MESSAGE }, { status: 503 });
  const mob = await admin.from("mobilisations").select("id, run_state").eq("access_token", token).maybeSingle();
  if (!mob.data || mob.data.run_state === "archived" || mob.data.run_state === "draft") {
    return Response.json({ ok: false, message: "This link is not active." }, { status: 404 });
  }
  const doc = await admin.from("documents").select("id, mobilisation_item_id, storage_path, file_name").eq("id", documentId).maybeSingle();
  if (!doc.data) return Response.json({ ok: false, message: "That file could not be found." }, { status: 404 });
  const item = await admin
    .from("mobilisation_items")
    .select("id")
    .eq("id", doc.data.mobilisation_item_id)
    .eq("mobilisation_id", mob.data.id)
    .maybeSingle();
  if (!item.data) return Response.json({ ok: false, message: "That file could not be found." }, { status: 404 });
  const preview = new URL(request.url).searchParams.get("preview") === "1";
  const path = preview ? previewPath(doc.data.storage_path) : doc.data.storage_path;
  const bytes = await readStored(admin, path);
  if (!bytes) return Response.json({ ok: false, message: "That file could not be opened." }, { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": preview ? "image/jpeg" : "application/pdf",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(preview ? "preview.jpg" : doc.data.file_name)}`,
    },
  });
}
