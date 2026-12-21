import 'server-only';

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createAdminClient } from '@/lib/supabase/admin';

function diskPath(customerId: string, personId: string, itemId: string) {
  return `/tmp/cobba-override-pdfs/${customerId}/${personId}/${itemId}.pdf`;
}

function storagePath(customerId: string, personId: string, itemId: string) {
  return `override-pdfs/${customerId}/${personId}/${itemId}.pdf`;
}

export async function writeOverridePdf(customerId: string, personId: string, itemId: string, bytes: Buffer) {
  const path = diskPath(customerId, personId, itemId);
  await mkdir(`/tmp/cobba-override-pdfs/${customerId}/${personId}`, { recursive: true });
  await writeFile(path, bytes);
  const admin = createAdminClient();
  if (!admin) return;
  await admin.storage.from('documents').upload(storagePath(customerId, personId, itemId), bytes, { contentType: 'application/pdf', upsert: true });
}

export async function readOverridePdf(customerId: string, personId: string, itemId: string) {
  const admin = createAdminClient();
  if (admin) {
    const stored = await admin.storage.from('documents').download(storagePath(customerId, personId, itemId));
    if (!stored.error && stored.data) return Buffer.from(await stored.data.arrayBuffer());
  }
  try {
    return await readFile(diskPath(customerId, personId, itemId));
  } catch {
    return null;
  }
}
