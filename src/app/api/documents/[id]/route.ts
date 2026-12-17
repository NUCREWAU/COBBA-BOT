import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guard";
import { readStored } from "@/lib/documents/save";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireApiUser();
  if (gate.response) return gate.response;
  if (!gate.session) return Response.json({ ok: false, message: "Sign in first." }, { status: 401 });
  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return Response.json({ ok: false, message: "That file could not be found." }, { status: 404 });
  }
  const doc = await gate.session.supabase.from("documents").select("id, storage_path, file_name").eq("id", id).maybeSingle();
  if (!doc.data) return Response.json({ ok: false, message: "That file could not be found." }, { status: 404 });
  await gate.session.supabase.rpc("record_view", { p_entity: "documents", p_entity_id: doc.data.id });
  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, message: "Downloads are not connected." }, { status: 503 });
  const bytes = await readStored(admin, doc.data.storage_path);
  if (!bytes) return Response.json({ ok: false, message: "That file could not be opened." }, { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(doc.data.file_name)}`,
    },
  });
}
