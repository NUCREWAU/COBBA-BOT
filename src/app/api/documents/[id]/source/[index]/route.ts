import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guard";
import { readStored } from "@/lib/documents/save";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string; index: string }> }) {
  const gate = await requireApiUser();
  if (gate.response) return gate.response;
  if (!gate.session || gate.session.profile.role === "candidate") {
    return Response.json({ ok: false, message: "Sign in first." }, { status: 401 });
  }
  const { id, index } = await context.params;
  const page = Number(index);
  if (!z.string().uuid().safeParse(id).success || !Number.isInteger(page) || page < 0 || page > 7) {
    return Response.json({ ok: false, message: "That page could not be found." }, { status: 404 });
  }
  const doc = await gate.session.supabase.from("documents").select("source_paths").eq("id", id).maybeSingle();
  const path = doc.data?.source_paths?.[page];
  if (!path) return Response.json({ ok: false, message: "That page could not be found." }, { status: 404 });
  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, message: "Downloads are not connected." }, { status: 503 });
  const bytes = await readStored(admin, path);
  if (!bytes) return Response.json({ ok: false, message: "That page could not be opened." }, { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
