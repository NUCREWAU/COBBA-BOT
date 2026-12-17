import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guard";
import { CleanError, resavePdf } from "@/lib/documents/save";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const editSchema = z.object({
  rotation: z.number().finite(),
  crop: z.object({
    x: z.number().finite(),
    y: z.number().finite(),
    w: z.number().finite(),
    h: z.number().finite(),
  }),
});

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireApiUser();
  if (gate.response) return gate.response;
  if (!gate.session || gate.session.profile.role === "candidate") {
    return Response.json({ ok: false, message: "Sign in first." }, { status: 401 });
  }
  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return Response.json({ ok: false, message: "That file could not be found." }, { status: 404 });
  }
  const doc = await gate.session.supabase.from("documents").select("source_paths, page_edits").eq("id", id).maybeSingle();
  if (!doc.data) return Response.json({ ok: false, message: "That file could not be found." }, { status: 404 });
  const count = doc.data.source_paths?.length ?? 0;
  const edits = Array.isArray(doc.data.page_edits) ? doc.data.page_edits : [];
  return Response.json({ ok: true, pages: count, edits });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireApiUser();
  if (gate.response) return gate.response;
  if (!gate.session || gate.session.profile.role === "candidate") {
    return Response.json({ ok: false, message: "Sign in first." }, { status: 401 });
  }
  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return Response.json({ ok: false, message: "That file could not be found." }, { status: 404 });
  }
  const owned = await gate.session.supabase.from("documents").select("id").eq("id", id).maybeSingle();
  if (!owned.data) return Response.json({ ok: false, message: "That file could not be found." }, { status: 404 });
  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, message: "Document storage is not connected." }, { status: 503 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, message: "That crop could not be read." }, { status: 400 });
  }
  const parsed = z.object({ pages: z.array(editSchema).min(1).max(8) }).safeParse(body);
  if (!parsed.success) return Response.json({ ok: false, message: "That crop could not be read." }, { status: 400 });
  try {
    const saved = await resavePdf(admin, { documentId: id, edits: parsed.data.pages });
    return Response.json({ ok: true, message: `Saved ${saved.fileName}` });
  } catch (error) {
    const message = error instanceof CleanError ? error.message : "The file could not be stored.";
    return Response.json({ ok: false, message }, { status: 400 });
  }
}
