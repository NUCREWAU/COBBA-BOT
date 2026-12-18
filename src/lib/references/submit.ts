import "server-only";

import { z } from "zod";
import { recordEvent } from "@/lib/engine/events";
import { applyNamePattern, DEFAULT_NAME_PATTERN } from "@/lib/engine/name";
import { advanceMobilisation } from "@/lib/engine/run";
import { STORAGE_MESSAGE, createAdminClient } from "@/lib/supabase/admin";
import { referenceSlot } from "./copy";
import { referencePdf } from "./pdf";

const formSchema = z.object({
  relationship: z.string().trim().min(1, "Add how you know them.").max(160),
  started: z.string().trim().max(40),
  ended: z.string().trim().max(40),
  duties: z.string().trim().max(1000),
  performance: z.string().trim().max(1000),
  safety: z.string().trim().max(1000),
  reliability: z.string().trim().max(1000),
  reemploy: z.enum(["Yes", "No"]),
  comments: z.string().trim().max(1000),
  signature: z.string().trim().min(1, "Add your name as the signature.").max(120),
  signedOn: z.string().trim().min(1, "Add the date.").max(20),
});

export async function submitReference(token: string, form: FormData) {
  if (token.length < 20 || token.length > 80) return { ok: false as const, message: "This link is not valid." };
  const admin = createAdminClient();
  if (!admin) return { ok: false as const, message: STORAGE_MESSAGE };
  const request = await admin
    .from("reference_requests")
    .select("id, tenant_id, mobilisation_id, candidate_id, referee_id, submitted_at")
    .eq("token", token)
    .maybeSingle();
  const current = request.data;
  if (!current) return { ok: false as const, message: "This link is not valid." };
  if (current.submitted_at) return { ok: true as const, message: "This reference is already in. Thank you." };
  const mob = await admin.from("mobilisations").select("id, run_state").eq("id", current.mobilisation_id).maybeSingle();
  if (!mob.data || mob.data.run_state === "archived" || mob.data.run_state === "draft") {
    return { ok: false as const, message: "This link is not active." };
  }
  const parsed = formSchema.safeParse({
    relationship: form.get("relationship"),
    started: String(form.get("started") ?? ""),
    ended: String(form.get("ended") ?? ""),
    duties: String(form.get("duties") ?? ""),
    performance: String(form.get("performance") ?? ""),
    safety: String(form.get("safety") ?? ""),
    reliability: String(form.get("reliability") ?? ""),
    reemploy: form.get("reemploy"),
    comments: String(form.get("comments") ?? ""),
    signature: form.get("signature"),
    signedOn: form.get("signedOn"),
  });
  if (!parsed.success) return { ok: false as const, message: parsed.error.issues[0]?.message ?? "Check the form." };
  const [referee, person, referees, tenant] = await Promise.all([
    admin.from("referees").select("first_name, surname, company, position_title").eq("id", current.referee_id).maybeSingle(),
    admin.from("candidates").select("full_name").eq("id", current.candidate_id).maybeSingle(),
    admin.from("referees").select("id").eq("candidate_id", current.candidate_id).order("created_at"),
    admin.from("tenants").select("document_name_pattern, name").eq("id", current.tenant_id).maybeSingle(),
  ]);
  if (!referee.data) return { ok: false as const, message: "This link is not valid." };
  const candidate = person.data?.full_name || "Candidate";
  const slot = (referees.data ?? []).findIndex((row) => row.id === current.referee_id) + 1;
  const fileName = applyNamePattern(tenant.data?.document_name_pattern || DEFAULT_NAME_PATTERN, {
    person: candidate,
    document: slot > 0 ? `Reference ${slot}` : "Reference",
  });
  const pdf = await referencePdf({
    candidate,
    referee: `${referee.data.first_name} ${referee.data.surname}`,
    company: referee.data.company,
    position: referee.data.position_title,
    relationship: parsed.data.relationship,
    started: parsed.data.started,
    ended: parsed.data.ended,
    duties: parsed.data.duties,
    performance: parsed.data.performance,
    safety: parsed.data.safety,
    reliability: parsed.data.reliability,
    reemploy: parsed.data.reemploy,
    comments: parsed.data.comments,
    signature: parsed.data.signature,
    signedOn: parsed.data.signedOn,
    brand: String(tenant.data?.name ?? "").trim() || "Reference",
  });
  const path = `${current.tenant_id}/references/${current.id}.pdf`;
  const bucket = await admin.storage.getBucket("documents");
  if (bucket.error) await admin.storage.createBucket("documents", { public: false });
  const uploaded = await admin.storage.from("documents").upload(path, pdf, { contentType: "application/pdf", upsert: true });
  if (uploaded.error) return { ok: false as const, message: "The reference could not be stored." };
  const saved = await admin
    .from("reference_requests")
    .update({
      submitted_at: new Date().toISOString(),
      answers: parsed.data,
      storage_path: path,
      file_name: fileName,
    })
    .eq("id", current.id)
    .is("submitted_at", null)
    .select("id");
  if (!saved.data?.length) return { ok: true as const, message: "This reference is already in. Thank you." };
  const items = await admin.from("mobilisation_items").select("id, title").eq("mobilisation_id", current.mobilisation_id);
  const item = (items.data ?? []).find((row) => referenceSlot(row.title) === (slot > 0 ? slot : null));
  if (item) {
    await admin.from("documents").insert({
      tenant_id: current.tenant_id,
      mobilisation_item_id: item.id,
      storage_path: path,
      file_name: fileName,
      mime_type: "application/pdf",
      byte_size: pdf.length,
      check_status: "accepted",
    });
    await admin
      .from("mobilisation_items")
      .update({ status: "done", sent_at: new Date().toISOString(), viewed_at: new Date().toISOString() })
      .eq("id", item.id);
  }
  await recordEvent(admin, {
    tenantId: current.tenant_id,
    mobilisationId: current.mobilisation_id,
    kind: "reference",
    detail: `${referee.data.first_name} ${referee.data.surname} returned the reference.`,
  });
  if (mob.data.run_state === "running") await advanceMobilisation(admin, current.mobilisation_id, { force: true });
  return { ok: true as const, message: "Thank you. The reference is in." };
}
