import "server-only";

import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { readLicenceClass } from "@/lib/documents/class";
import { CleanError, autoEdit, pagesFromUploads, renderPdf } from "@/lib/documents/clean";
import { recordEvent } from "@/lib/engine/events";
import { applyNamePattern, DEFAULT_NAME_PATTERN } from "@/lib/engine/name";
import { applyDocumentCheck } from "@/lib/integrations/checks";
import type { AnswerLine } from "./compose";
import { answersPdf, prependAnswers } from "./pdf";

const BUCKET = "documents";

async function bucket(admin: SupabaseClient) {
  const existing = await admin.storage.getBucket(BUCKET);
  if (existing.error) await admin.storage.createBucket(BUCKET, { public: false });
}

async function upload(admin: SupabaseClient, path: string, body: Buffer, contentType: string) {
  const saved = await admin.storage.from(BUCKET).upload(path, body, { contentType, upsert: true });
  if (saved.error) throw new CleanError("The file could not be stored.");
}

async function textPreview(title: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="280"><rect width="100%" height="100%" fill="#ffffff"/><text x="36" y="84" font-size="28" fill="#111111">${title.replace(/[&<>]/g, "")}</text></svg>`;
  try {
    return await sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer();
  } catch {
    return sharp({ create: { width: 40, height: 40, channels: 3, background: "#ffffff" } }).jpeg().toBuffer();
  }
}

async function cleanedPages(files: { bytes: Uint8Array; mime: string }[]) {
  const pages: Buffer[] = [];
  for (let index = 0; index < files.length; index += 4) {
    const chunk = await pagesFromUploads(files.slice(index, index + 4));
    pages.push(...chunk);
    if (pages.length > 8) throw new CleanError("Send up to 8 pages.");
  }
  return pages.slice(0, 8);
}

export async function storeFormDocument(
  admin: SupabaseClient,
  input: {
    tenantId: string;
    itemId: string;
    mobilisationId: string;
    person: string;
    title: string;
    classCode?: string;
    lines: AnswerLine[];
    files: { bytes: Uint8Array; mime: string }[];
  },
) {
  await bucket(admin);
  const tenant = await admin.from("tenants").select("name").eq("id", input.tenantId).maybeSingle();
  const answers = await answersPdf(input.title, input.lines, String(tenant.data?.name ?? "").trim() || "Onboarding");
  let pdf = answers;
  let preview = await textPreview(input.title);
  let sources: Buffer[] = [];
  let edits: { rotation: number; crop: { x: number; y: number; w: number; h: number } }[] = [];
  if (input.files.length > 0) {
    sources = await cleanedPages(input.files);
    edits = [];
    for (const source of sources) edits.push(await autoEdit(source));
    const rendered = await renderPdf(sources, edits);
    pdf = await prependAnswers(answers, rendered.pdf);
    preview = rendered.preview;
  }
  if (pdf.length > 10 * 1024 * 1024) throw new CleanError("That file is too large.");
  const pattern = await admin.from("tenants").select("document_name_pattern").eq("id", input.tenantId).maybeSingle();
  const readClass = input.classCode || (/driver/i.test(input.title) && sources[0] ? await readLicenceClass(sources[0]) : "");
  const fileName = applyNamePattern(pattern.data?.document_name_pattern || DEFAULT_NAME_PATTERN, {
    person: input.person,
    document: input.title,
    classCode: readClass,
  });
  const documentId = randomUUID();
  const base = `${input.tenantId}/${input.itemId}/${documentId}`;
  const pdfPath = `${base}.pdf`;
  const previewPath = `${base}-preview.jpg`;
  const sourcePaths = sources.map((_, index) => `${base}-source-${index}.jpg`);
  await upload(admin, pdfPath, pdf, "application/pdf");
  await upload(admin, previewPath, preview, "image/jpeg");
  for (let index = 0; index < sources.length; index += 1) await upload(admin, sourcePaths[index], sources[index], "image/jpeg");
  if (sources.length > 0) {
    const finished = await admin.rpc("finish_checklist_file", {
      p_item: input.itemId,
      p_document: documentId,
      p_path: pdfPath,
      p_file_name: fileName,
      p_bytes: pdf.length,
      p_sources: sourcePaths,
      p_edits: edits,
    });
    if (finished.error || !finished.data) throw new CleanError("The file could not be stored.");
    await applyDocumentCheck(admin, {
      documentId,
      itemId: input.itemId,
      tenantId: input.tenantId,
      preview,
    });
  } else {
    const saved = await admin.from("documents").insert({
      id: documentId,
      tenant_id: input.tenantId,
      mobilisation_item_id: input.itemId,
      storage_path: pdfPath,
      file_name: fileName,
      mime_type: "application/pdf",
      byte_size: pdf.length,
      check_status: "accepted",
    });
    if (saved.error) throw new CleanError("The file could not be stored.");
    const marked = await admin.from("mobilisation_items").update({ status: "done" }).eq("id", input.itemId).eq("tenant_id", input.tenantId);
    if (marked.error) throw new CleanError("The file could not be stored.");
  }
  await recordEvent(admin, {
    tenantId: input.tenantId,
    mobilisationId: input.mobilisationId,
    kind: "filed",
    detail: `Filed ${fileName}.`,
  });
  return { fileName };
}
