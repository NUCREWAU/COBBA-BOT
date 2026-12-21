import 'server-only';

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createAdminClient } from '@/lib/supabase/admin';

function diskPath(customerId: string, templateId: string, itemId: string) {
  return `/tmp/cobba-template-forms/${customerId}/${templateId}/${itemId}`;
}

function storagePath(customerId: string, templateId: string, itemId: string) {
  return `template-forms/${customerId}/${templateId}/${itemId}`;
}

export async function writeTemplateFormFile(customerId: string, templateId: string, itemId: string, bytes: Buffer, contentType: string) {
  const path = diskPath(customerId, templateId, itemId);
  await mkdir(`/tmp/cobba-template-forms/${customerId}/${templateId}`, { recursive: true });
  await writeFile(path, bytes);
  await writeFile(`${path}.type`, contentType);
  const admin = createAdminClient();
  if (!admin) return;
  await admin.storage.from('documents').upload(storagePath(customerId, templateId, itemId), bytes, { contentType, upsert: true });
}

export async function readTemplateFormFile(customerId: string, templateId: string, itemId: string) {
  const admin = createAdminClient();
  if (admin) {
    const stored = await admin.storage.from('documents').download(storagePath(customerId, templateId, itemId));
    if (!stored.error && stored.data) {
      return { bytes: Buffer.from(await stored.data.arrayBuffer()), contentType: stored.data.type || 'application/pdf' };
    }
  }
  try {
    const bytes = await readFile(diskPath(customerId, templateId, itemId));
    const contentType = await readFile(`${diskPath(customerId, templateId, itemId)}.type`, 'utf8').catch(() => 'application/pdf');
    return { bytes, contentType };
  } catch {
    return null;
  }
}
