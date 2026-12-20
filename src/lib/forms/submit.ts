import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { CleanError } from "@/lib/documents/clean";
import { advanceMobilisation } from "@/lib/engine/run";
import { itemTakesFile } from "@/lib/engine/plan";
import type { RefereeInput } from "@/lib/references/people";
import { linkTokenOk } from "@/lib/http/short-code";
import { STORAGE_MESSAGE, createAdminClient } from "@/lib/supabase/admin";
import { loadMaster } from "./attach";
import { candidateSections, readAnswers, type LiveItem } from "./compose";
import { fileKnownReferees } from "./known";
import { parseFields } from "./master";
import { storeFormDocument } from "./store";

async function saveReferees(admin: SupabaseClient, tenantId: string, candidateId: string, rows: RefereeInput[]) {
  const existing = await admin.from("referees").select("email").eq("candidate_id", candidateId);
  const emails = new Set((existing.data ?? []).map((row) => String(row.email ?? "").toLowerCase()).filter(Boolean));
  const fresh = rows.filter((row) => !row.email || !emails.has(row.email.toLowerCase()));
  if (fresh.length === 0) return;
  const saved = await admin.from("referees").insert(
    fresh.map((row) => ({
      tenant_id: tenantId,
      candidate_id: candidateId,
      first_name: row.firstName,
      surname: row.surname,
      company: row.company,
      position_title: row.position,
      email: row.email || null,
      mobile: row.mobile || null,
    })),
  );
  if (saved.error) throw new CleanError("The referees could not be saved.");
}

export async function submitCandidateForm(token: string, form: FormData) {
  if (!linkTokenOk(token)) return { ok: false, saved: false, message: "This link is not active." };
  const admin = createAdminClient();
  if (!admin) return { ok: false, saved: false, message: STORAGE_MESSAGE };
  const mob = await admin.from("mobilisations").select("id, tenant_id, run_state, candidate_id").eq("access_token", token).maybeSingle();
  if (!mob.data || mob.data.run_state === "archived" || mob.data.run_state === "draft") {
    return { ok: false, saved: false, message: "This link is not active." };
  }
  try {
    await fileKnownReferees(admin, mob.data.id);
  } catch {
    // The form can still collect referee details below.
  }
  const [itemsResult, personResult, refereeResult] = await Promise.all([
    admin.from("mobilisation_items").select("id, title, status, kind, master_key, form_fields, requires_document, section_order, item_order, enabled").eq("mobilisation_id", mob.data.id),
    admin.from("candidates").select("full_name").eq("id", mob.data.candidate_id).maybeSingle(),
    admin.from("referees").select("id", { count: "exact", head: true }).eq("candidate_id", mob.data.candidate_id),
  ]);
  const master = await loadMaster(admin, mob.data.tenant_id);
  const items: LiveItem[] = (itemsResult.data ?? []).filter((item) => item.enabled !== false).map((item) => ({
    id: item.id,
    title: item.title,
    status: item.status,
    kind: item.kind,
    masterKey: item.master_key,
    formFields: parseFields(item.form_fields),
    takesFile: itemTakesFile(item),
    sectionOrder: Number(item.section_order ?? 0),
    itemOrder: Number(item.item_order ?? 0),
  }));
  const sections = candidateSections({ master, items, refereeCount: refereeResult.count ?? 0 });
  const person = personResult.data?.full_name || "Candidate";
  const saved: string[] = [];
  const missing: string[] = [];
  for (const section of sections) {
    if (!section.itemId) {
      missing.push(section.title);
      continue;
    }
    const values: Record<string, string> = {};
    const present = new Set<string>();
    const uploads: { key: string; bytes: Uint8Array; mime: string }[] = [];
    for (const field of section.fields) {
      if (field.kind === "file") {
        const entry = form.get(`file:${section.key}:${field.key}`);
        if (entry instanceof File && entry.size > 0) {
          if (entry.size > 10 * 1024 * 1024) {
            return { ok: false, saved: saved.length > 0, message: "Each file needs to be under 10 MB." };
          }
          present.add(field.key);
          uploads.push({ key: field.key, bytes: new Uint8Array(await entry.arrayBuffer()), mime: entry.type || "application/octet-stream" });
        }
        continue;
      }
      values[field.key] = field.kind === "note" ? (form.get(`a:${section.key}:${field.key}`) ? "Yes" : "") : String(form.get(`a:${section.key}:${field.key}`) ?? "");
    }
    const read = readAnswers(section, values, present);
    if (!read.ok) {
      if (section.fields.some((field) => field.required) || !read.empty) missing.push(section.title);
      continue;
    }
    try {
      if (section.key === "references") await saveReferees(admin, mob.data.tenant_id, mob.data.candidate_id, read.referees);
      const files = read.fileKeys.flatMap((key) => {
        const file = uploads.find((entry) => entry.key === key);
        return file ? [{ bytes: file.bytes, mime: file.mime }] : [];
      });
      await storeFormDocument(admin, {
        tenantId: mob.data.tenant_id,
        itemId: section.itemId,
        mobilisationId: mob.data.id,
        person,
        title: section.title,
        classCode: read.classCode,
        lines: read.lines,
        files,
      });
      saved.push(section.title);
    } catch (error) {
      if (saved.length > 0 && mob.data.run_state === "running") await advanceMobilisation(admin, mob.data.id, { force: true });
      const message = error instanceof CleanError ? error.message : "That section could not be stored.";
      return { ok: false, saved: saved.length > 0, message: saved.length > 0 ? `Saved ${saved.join(", ")}. ${message}` : message };
    }
  }
  if (saved.length > 0 && mob.data.run_state === "running") await advanceMobilisation(admin, mob.data.id, { force: true });
  if (missing.length > 0) {
    const lead = saved.length > 0 ? `Saved ${saved.join(", ")}. ` : "";
    return { ok: false, saved: saved.length > 0, message: `${lead}Still needed: ${missing.join(", ")}.` };
  }
  return { ok: true, saved: saved.length > 0, message: saved.length > 0 ? "Saved. The rest of the checklist keeps going." : "This form is already complete." };
}
