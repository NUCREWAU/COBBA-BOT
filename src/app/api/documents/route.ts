import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guard";
import { CleanError, readFormFiles, storeCleanPdf } from "@/lib/documents/save";
import { itemTakesFile } from "@/lib/engine/plan";
import { advanceMobilisation } from "@/lib/engine/run";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const gate = await requireApiUser();
  if (gate.response) return gate.response;
  if (!gate.session) return Response.json({ ok: false, message: "Sign in first." }, { status: 401 });
  const session = gate.session;
  if (session.profile.role === "candidate") {
    return Response.json({ ok: false, message: "Use the checklist link to send a file." }, { status: 403 });
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ ok: false, message: "That file could not be read." }, { status: 400 });
  }
  const itemId = z.string().uuid().safeParse(form.get("itemId"));
  if (!itemId.success) return Response.json({ ok: false, message: "Choose a checklist item." }, { status: 400 });
  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, message: "Document storage is not connected." }, { status: 503 });
  const item = await session.supabase
    .from("mobilisation_items")
    .select("id, title, requires_document, kind, mobilisation_id")
    .eq("id", itemId.data)
    .maybeSingle();
  if (!item.data || !itemTakesFile(item.data)) {
    return Response.json({ ok: false, message: "That item does not take a file." }, { status: 403 });
  }
  const mob = await session.supabase
    .from("mobilisations")
    .select("id, tenant_id, run_state, candidate_id")
    .eq("id", item.data.mobilisation_id)
    .maybeSingle();
  if (!mob.data || mob.data.run_state === "archived") {
    return Response.json({ ok: false, message: "This mobilisation is not taking files." }, { status: 403 });
  }
  const person = await session.supabase.from("candidates").select("full_name").eq("id", mob.data.candidate_id).maybeSingle();
  try {
    const saved = await storeCleanPdf(admin, {
      tenantId: mob.data.tenant_id,
      itemId: item.data.id,
      mobilisationId: mob.data.id,
      person: person.data?.full_name || "Candidate",
      title: item.data.title,
      files: await readFormFiles(form),
    });
    if (mob.data.run_state === "running") await advanceMobilisation(session.supabase, mob.data.id, { force: true });
    return Response.json({ ok: true, message: `Stored in Sydney as ${saved.fileName}` });
  } catch (error) {
    const message = error instanceof CleanError ? error.message : "The file could not be stored.";
    return Response.json({ ok: false, message }, { status: 400 });
  }
}
