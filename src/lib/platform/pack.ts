import "server-only";

import JSZip from "jszip";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

async function ensureBucket(admin: NonNullable<ReturnType<typeof createAdminClient>>) {
  const existing = await admin.storage.getBucket("documents");
  if (!existing.error) return;
  await admin.storage.createBucket("documents", { public: false });
}

export async function buildPackZip(
  supabase: SupabaseClient,
  input: { tenantId: string; mobilisationId: string; title: string; fileName?: string },
) {
  const admin = createAdminClient();
  if (!admin) return { ok: false as const, message: "Pack storage is not connected." };
  const items = await supabase
    .from("mobilisation_items")
    .select("id, title, status, kind, section_label, section_order, item_order")
    .eq("mobilisation_id", input.mobilisationId);
  if (items.error || !items.data) return { ok: false as const, message: "The pack could not be built." };
  if (items.data.length === 0) return { ok: false as const, message: "This mobilisation has no checklist yet." };
  const waiting = items.data.some((item) => item.kind !== "pack" && item.status !== "done");
  if (waiting) return { ok: false as const, message: "The pack waits until every item is done." };
  const docs = await supabase
    .from("documents")
    .select("storage_path, file_name, mobilisation_item_id")
    .in(
      "mobilisation_item_id",
      items.data.map((item) => item.id),
    );
  if (docs.error) return { ok: false as const, message: "The pack could not be built." };
  await ensureBucket(admin);
  const zip = new JSZip();
  const lines = [...items.data]
    .sort((a, b) => a.section_order - b.section_order || a.item_order - b.item_order)
    .map((item) => `${item.section_label}: ${item.title} — Done`);
  zip.file("index.txt", `${input.title}\n\n${lines.join("\n")}\n`);
  for (const doc of docs.data ?? []) {
    const file = await admin.storage.from("documents").download(doc.storage_path);
    if (file.data) {
      const bytes = new Uint8Array(await file.data.arrayBuffer());
      zip.file(doc.file_name || "file", bytes);
    }
  }
  const bytes = await zip.generateAsync({ type: "uint8array" });
  const path = `${input.tenantId}/packs/${input.mobilisationId}.zip`;
  const uploaded = await admin.storage.from("documents").upload(path, bytes, {
    contentType: "application/zip",
    upsert: true,
  });
  if (uploaded.error) return { ok: false as const, message: "The pack could not be stored." };
  const saved = await supabase.from("packs").upsert(
    {
      tenant_id: input.tenantId,
      mobilisation_id: input.mobilisationId,
      storage_path: path,
      status: "ready",
    },
    { onConflict: "mobilisation_id" },
  );
  if (saved.error) return { ok: false as const, message: "The pack could not be stored." };
  return { ok: true as const, message: "The pack is stored in Sydney.", bytes, fileName: input.fileName };
}
