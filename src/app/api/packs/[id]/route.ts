import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guard";
import { STORAGE_MESSAGE, createAdminClient } from "@/lib/supabase/admin";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireApiUser();
  if (gate.response) return gate.response;
  if (!gate.session) return Response.json({ ok: false, message: "Sign in first." }, { status: 401 });
  if (gate.session.profile.role === "candidate") {
    return Response.json({ ok: false, message: "This page is for the team." }, { status: 403 });
  }
  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return Response.json({ ok: false, message: "That pack could not be found." }, { status: 404 });
  }
  const pack = await gate.session.supabase.from("packs").select("id, storage_path").eq("id", id).maybeSingle();
  if (!pack.data?.storage_path) return Response.json({ ok: false, message: "That pack could not be found." }, { status: 404 });
  await gate.session.supabase.rpc("record_view", { p_entity: "packs", p_entity_id: pack.data.id });
  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, message: STORAGE_MESSAGE }, { status: 503 });
  const signed = await admin.storage.from("documents").createSignedUrl(pack.data.storage_path, 60);
  if (signed.error || !signed.data?.signedUrl) {
    return Response.json({ ok: false, message: "That pack could not be opened." }, { status: 500 });
  }
  return Response.redirect(signed.data.signedUrl);
}
