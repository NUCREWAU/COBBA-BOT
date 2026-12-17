import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guard";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireApiUser();
  if (gate.response) return gate.response;
  if (!gate.session) return Response.json({ ok: false, message: "Sign in first." }, { status: 401 });
  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return Response.json({ ok: false, message: "That file could not be found." }, { status: 404 });
  }
  const doc = await gate.session.supabase.from("documents").select("id, storage_path").eq("id", id).maybeSingle();
  if (!doc.data) return Response.json({ ok: false, message: "That file could not be found." }, { status: 404 });
  await gate.session.supabase.rpc("record_view", { p_entity: "documents", p_entity_id: doc.data.id });
  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, message: "Downloads are not connected." }, { status: 503 });
  const signed = await admin.storage.from("documents").createSignedUrl(doc.data.storage_path, 60);
  if (signed.error || !signed.data?.signedUrl) {
    return Response.json({ ok: false, message: "That file could not be opened." }, { status: 500 });
  }
  return Response.redirect(signed.data.signedUrl);
}
