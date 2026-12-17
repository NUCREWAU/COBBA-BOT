import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guard";
import { advanceMobilisation } from "@/lib/engine/run";
import { checkDocument } from "@/lib/integrations/checks";
import { createAdminClient } from "@/lib/supabase/admin";

const allowed = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

function safeName(name: string) {
  const clean = name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/-+/g, "-").slice(0, 80);
  return clean || "file";
}

export async function POST(request: Request) {
  const gate = await requireApiUser();
  if (gate.response) return gate.response;
  if (!gate.session) return Response.json({ ok: false, message: "Sign in first." }, { status: 401 });
  const session = gate.session;
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ ok: false, message: "That file could not be read." }, { status: 400 });
  }
  const itemId = z.string().uuid().safeParse(form.get("itemId"));
  const file = form.get("file");
  if (!itemId.success || !(file instanceof File)) {
    return Response.json({ ok: false, message: "Choose a file." }, { status: 400 });
  }
  if (!allowed.has(file.type) || file.size <= 0 || file.size > 10 * 1024 * 1024) {
    return Response.json({ ok: false, message: "Use a PDF or image under 10 MB." }, { status: 400 });
  }
  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, message: "Document storage is not connected." }, { status: 503 });
  const existing = await admin.storage.getBucket("documents");
  if (existing.error) await admin.storage.createBucket("documents", { public: false });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const path = `${session.profile.tenant_id}/${itemId.data}/${randomUUID()}-${safeName(file.name)}`;
  const uploaded = await admin.storage.from("documents").upload(path, bytes, { contentType: file.type, upsert: false });
  if (uploaded.error) return Response.json({ ok: false, message: "The file could not be stored." }, { status: 500 });
  const attached = await session.supabase.rpc("attach_document", {
    p_item: itemId.data,
    p_path: path,
    p_file_name: safeName(file.name),
    p_mime: file.type,
    p_bytes: file.size,
  });
  if (attached.error || !attached.data) {
    await admin.storage.from("documents").remove([path]);
    return Response.json({ ok: false, message: "The file could not be stored." }, { status: 403 });
  }
  const review = await checkDocument({ bytes, mime: file.type });
  if (review.ran && review.status !== "pending") {
    await admin.from("documents").update({ check_status: review.status }).eq("id", attached.data).eq("tenant_id", session.profile.tenant_id);
  }
  const parent = await session.supabase.from("mobilisation_items").select("mobilisation_id").eq("id", itemId.data).maybeSingle();
  if (parent.data?.mobilisation_id) await advanceMobilisation(session.supabase, parent.data.mobilisation_id, { force: true });
  return Response.json({ ok: true, message: review.ran ? "Stored in Sydney and sent for a check." : "Stored in Sydney." });
}
