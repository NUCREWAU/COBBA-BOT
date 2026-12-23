import "server-only";

import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { licenceTitle, readLicenceClass } from "@/lib/documents/class";
import { recordEvent } from "@/lib/engine/events";
import { applyNamePattern, DEFAULT_NAME_PATTERN } from "@/lib/engine/name";
import { applyDocumentCheck } from "@/lib/integrations/checks";
import { CleanError, autoEdit, clampEdit, pagesFromUploads, renderPdf, type PageEdit } from "./clean";

export { CleanError };

const BUCKET = "documents";

async function bucket(admin: SupabaseClient) {
  const existing = await admin.storage.getBucket(BUCKET);
  if (existing.error) await admin.storage.createBucket(BUCKET, { public: false });
}

function pathsFor(tenantId: string, itemId: string, documentId: string, count: number) {
  const base = `${tenantId}/${itemId}/${documentId}`;
  return {
    pdf: `${base}.pdf`,
    preview: `${base}-preview.jpg`,
    sources: Array.from({ length: count }, (_, index) => `${base}-source-${index}.jpg`),
  };
}

async function upload(admin: SupabaseClient, path: string, body: Buffer, contentType: string) {
  const saved = await admin.storage.from(BUCKET).upload(path, body, { contentType, upsert: true });
  if (saved.error) throw new CleanError("The file could not be stored.");
}

export async function readFormFiles(form: FormData) {
  const incoming = form.getAll("files").filter((entry): entry is File => entry instanceof File && entry.size > 0);
  const single = form.get("file");
  if (single instanceof File && single.size > 0) incoming.push(single);
  if (incoming.length < 1) throw new CleanError("Choose a photo, scan or PDF.");
  if (incoming.length > 4) throw new CleanError("Send one to four files.");
  const files: { bytes: Uint8Array; mime: string }[] = [];
  for (const file of incoming) {
    if (file.size > 10 * 1024 * 1024) throw new CleanError("Each file needs to be under 10 MB.");
    files.push({ bytes: new Uint8Array(await file.arrayBuffer()), mime: file.type || "application/octet-stream" });
  }
  return files;
}

export async function storeCleanPdf(
  admin: SupabaseClient,
  input: {
    tenantId: string;
    itemId: string;
    mobilisationId?: string;
    person: string;
    title: string;
    files: { bytes: Uint8Array; mime: string }[];
  },
) {
  await bucket(admin);
  const sources = await pagesFromUploads(input.files);
  const edits = [];
  for (const source of sources) edits.push(await autoEdit(source));
  const rendered = await renderPdf(sources, edits);
  const pattern = await admin.from("tenants").select("document_name_pattern").eq("id", input.tenantId).maybeSingle();
  const classCode = licenceTitle(input.title) ? await readLicenceClass(sources[0]) : "";
  const fileName = applyNamePattern(pattern.data?.document_name_pattern || DEFAULT_NAME_PATTERN, {
    person: input.person,
    document: input.title,
    classCode,
  });
  const existing = await admin
    .from("documents")
    .select("id, storage_path, source_paths")
    .eq("mobilisation_item_id", input.itemId)
    .eq("tenant_id", input.tenantId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const documentId = existing.data?.id ?? randomUUID();
  const stored = pathsFor(input.tenantId, input.itemId, documentId, sources.length);
  const previous = [existing.data?.storage_path, ...(existing.data?.source_paths ?? [])].filter((path): path is string => Boolean(path));
  const next = new Set([stored.pdf, stored.preview, ...stored.sources]);
  const stale = previous.filter((path) => !next.has(path) && !path.endsWith("-preview.jpg"));
  if (stale.length > 0) await admin.storage.from(BUCKET).remove(stale);
  try {
    await upload(admin, stored.pdf, rendered.pdf, "application/pdf");
    await upload(admin, stored.preview, rendered.preview, "image/jpeg");
    for (let index = 0; index < sources.length; index += 1) {
      await upload(admin, stored.sources[index], sources[index], "image/jpeg");
    }
    const finished = await admin.rpc("finish_checklist_file", {
      p_item: input.itemId,
      p_document: documentId,
      p_path: stored.pdf,
      p_file_name: fileName,
      p_bytes: rendered.pdf.length,
      p_sources: stored.sources,
      p_edits: edits,
    });
    if (finished.error || !finished.data) throw new CleanError("The file could not be stored.");
    await applyDocumentCheck(admin, {
      documentId,
      itemId: input.itemId,
      tenantId: input.tenantId,
      preview: rendered.preview,
    });
    if (input.mobilisationId) {
      await recordEvent(admin, {
        tenantId: input.tenantId,
        mobilisationId: input.mobilisationId,
        kind: "filed",
        detail: `Filed ${fileName}.`,
      });
    }
    return { id: documentId, fileName };
  } catch (error) {
    if (error instanceof CleanError) throw error;
    throw new CleanError("The file could not be stored.");
  }
}

export async function resavePdf(admin: SupabaseClient, input: { documentId: string; edits: PageEdit[] }) {
  await bucket(admin);
  const doc = await admin
    .from("documents")
    .select("id, tenant_id, mobilisation_item_id, storage_path, source_paths, file_name")
    .eq("id", input.documentId)
    .maybeSingle();
  const row = doc.data;
  if (!row?.source_paths?.length) throw new CleanError("The original photo is not available to adjust.");
  if (input.edits.length !== row.source_paths.length) throw new CleanError("Each page needs a crop.");
  const edits = input.edits.map((edit) => clampEdit(edit));
  const sources: Buffer[] = [];
  for (const path of row.source_paths as string[]) {
    const downloaded = await admin.storage.from(BUCKET).download(path);
    if (downloaded.error || !downloaded.data) throw new CleanError("The original photo could not be opened.");
    sources.push(Buffer.from(await downloaded.data.arrayBuffer()));
  }
  const rendered = await renderPdf(sources, edits);
  const preview = row.storage_path.replace(/\.pdf$/, "-preview.jpg");
  await upload(admin, row.storage_path, rendered.pdf, "application/pdf");
  await upload(admin, preview, rendered.preview, "image/jpeg");
  const finished = await admin.rpc("finish_checklist_file", {
    p_item: row.mobilisation_item_id,
    p_document: row.id,
    p_path: row.storage_path,
    p_file_name: row.file_name,
    p_bytes: rendered.pdf.length,
    p_sources: row.source_paths,
    p_edits: edits,
  });
  if (finished.error) throw new CleanError("The file could not be stored.");
  await applyDocumentCheck(admin, {
    documentId: row.id,
    itemId: row.mobilisation_item_id,
    tenantId: row.tenant_id,
    preview: rendered.preview,
  });
  return { fileName: row.file_name as string };
}

export async function readStored(admin: SupabaseClient, path: string) {
  const downloaded = await admin.storage.from(BUCKET).download(path);
  if (downloaded.error || !downloaded.data) return null;
  return Buffer.from(await downloaded.data.arrayBuffer());
}

export function previewPath(pdfPath: string) {
  return pdfPath.replace(/\.pdf$/, "-preview.jpg");
}
