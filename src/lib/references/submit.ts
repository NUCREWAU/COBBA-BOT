import "server-only";

import { z } from "zod";
import { recordEvent } from "@/lib/engine/events";
import { applyNamePattern, DEFAULT_NAME_PATTERN } from "@/lib/engine/name";
import { advanceMobilisation } from "@/lib/engine/run";
import { linkTokenOk } from "@/lib/http/short-code";
import { STORAGE_MESSAGE, createAdminClient } from "@/lib/supabase/admin";
import { referenceSlot } from "./copy";
import { referencePdf } from "./pdf";
import { LEAVE_OPTIONS, REHIRE_OPTIONS, RELATIONSHIPS, SCALE_OPTIONS, splitRefereeName } from "./questions";

const longText = z.string().trim().min(1, "Complete each reference question.").max(2000);
const optionalText = z.string().trim().max(2000);

const formSchema = z.object({
  fullName: z.string().trim().min(1, "Add your full name.").max(160),
  position: z.string().trim().min(1, "Add your position.").max(160),
  company: z.string().trim().min(1, "Add the company.").max(160),
  contactNumber: z.string().trim().min(8, "Add a contact number.").max(40),
  email: z.string().trim().email("Add a valid email.").max(200),
  relationship: z.enum(RELATIONSHIPS),
  employedDates: longText,
  responsibilities: longText,
  technicalSkills: longText,
  problemSolving: longText,
  teamwork: longText,
  behaviour: longText,
  safety: longText,
  adjustments: longText,
  rehire: z.enum(REHIRE_OPTIONS),
  comments: optionalText,
  reliability: z.enum(SCALE_OPTIONS),
  fitness: z.enum(SCALE_OPTIONS),
  procedures: z.enum(SCALE_OPTIONS),
  attitude: z.enum(SCALE_OPTIONS),
  quality: z.enum(SCALE_OPTIONS),
  anythingElse: optionalText,
  leftOnGoodTerms: z.enum(LEAVE_OPTIONS),
  leaveReason: optionalText,
  confirmed: z.literal("I confirm"),
});

function field(form: FormData, key: string) {
  return String(form.get(key) ?? "");
}

export async function submitReference(token: string, form: FormData) {
  if (!linkTokenOk(token)) return { ok: false as const, message: "This link is not valid." };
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
  const mob = await admin.from("mobilisations").select("id, run_state, role_name").eq("id", current.mobilisation_id).maybeSingle();
  if (!mob.data || mob.data.run_state === "archived" || mob.data.run_state === "draft") {
    return { ok: false as const, message: "This link is not active." };
  }
  const parsed = formSchema.safeParse({
    fullName: field(form, "fullName"),
    position: field(form, "position"),
    company: field(form, "company"),
    contactNumber: field(form, "contactNumber"),
    email: field(form, "email"),
    relationship: field(form, "relationship"),
    employedDates: field(form, "employedDates"),
    responsibilities: field(form, "responsibilities"),
    technicalSkills: field(form, "technicalSkills"),
    problemSolving: field(form, "problemSolving"),
    teamwork: field(form, "teamwork"),
    behaviour: field(form, "behaviour"),
    safety: field(form, "safety"),
    adjustments: field(form, "adjustments"),
    rehire: field(form, "rehire"),
    comments: field(form, "comments"),
    reliability: field(form, "reliability"),
    fitness: field(form, "fitness"),
    procedures: field(form, "procedures"),
    attitude: field(form, "attitude"),
    quality: field(form, "quality"),
    anythingElse: field(form, "anythingElse"),
    leftOnGoodTerms: field(form, "leftOnGoodTerms"),
    leaveReason: field(form, "leaveReason"),
    confirmed: field(form, "confirmed"),
  });
  if (!parsed.success) return { ok: false as const, message: parsed.error.issues[0]?.message ?? "Check the form." };
  const [referee, person, referees, tenant] = await Promise.all([
    admin.from("referees").select("id, first_name, surname").eq("id", current.referee_id).maybeSingle(),
    admin.from("candidates").select("full_name").eq("id", current.candidate_id).maybeSingle(),
    admin.from("referees").select("id").eq("candidate_id", current.candidate_id).order("created_at"),
    admin.from("tenants").select("document_name_pattern, name").eq("id", current.tenant_id).maybeSingle(),
  ]);
  if (!referee.data) return { ok: false as const, message: "This link is not valid." };
  const names = splitRefereeName(parsed.data.fullName);
  await admin
    .from("referees")
    .update({
      first_name: names.first,
      surname: names.surname,
      position_title: parsed.data.position,
      company: parsed.data.company,
      mobile: parsed.data.contactNumber,
      email: parsed.data.email,
    })
    .eq("id", current.referee_id);
  const candidate = person.data?.full_name || "Candidate";
  const slot = (referees.data ?? []).findIndex((row) => row.id === current.referee_id) + 1;
  const fileName = applyNamePattern(tenant.data?.document_name_pattern || DEFAULT_NAME_PATTERN, {
    person: candidate,
    document: slot > 0 ? `Reference ${slot}` : "Reference",
  });
  const pdf = await referencePdf({
    candidate,
    role: String(mob.data.role_name ?? "").trim(),
    referee: parsed.data.fullName,
    brand: String(tenant.data?.name ?? "").trim() || "Reference",
    answers: parsed.data,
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
    detail: `${parsed.data.fullName} returned the reference.`,
  });
  if (mob.data.run_state === "running") await advanceMobilisation(admin, current.mobilisation_id, { force: true });
  return { ok: true as const, message: "Thank you. The reference is in." };
}
