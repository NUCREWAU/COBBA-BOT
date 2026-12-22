import 'server-only';

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createAdminClient } from '@/lib/supabase/admin';

export type OnboardCvFile = {
  fileName: string;
  contentType: string;
  bytes: Buffer;
};

type CvMeta = { fileName: string; contentType: string };

function safeId(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) || 'anon';
}

function diskDir(customerId: string) {
  return `/tmp/cobba-onboard-cv/${safeId(customerId)}`;
}

function diskPath(customerId: string, id: string) {
  return `${diskDir(customerId)}/${safeId(id)}`;
}

function metaPath(customerId: string, id: string) {
  return `${diskPath(customerId, id)}.json`;
}

function storagePath(customerId: string, id: string) {
  return `onboard-cv/${safeId(customerId)}/${safeId(id)}`;
}

export function cvContentType(fileName: string, fallback = '') {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (lower.endsWith('.doc')) return 'application/msword';
  return fallback || 'application/octet-stream';
}

export function isCvFileName(fileName: string) {
  return /\.(pdf|docx|doc)$/i.test(fileName);
}

async function writeLocal(customerId: string, id: string, file: OnboardCvFile) {
  await mkdir(diskDir(customerId), { recursive: true });
  await writeFile(diskPath(customerId, id), file.bytes);
  await writeFile(metaPath(customerId, id), JSON.stringify({ fileName: file.fileName, contentType: file.contentType } satisfies CvMeta));
}

async function readLocal(customerId: string, id: string): Promise<OnboardCvFile | null> {
  try {
    const [bytes, metaRaw] = await Promise.all([readFile(diskPath(customerId, id)), readFile(metaPath(customerId, id), 'utf8')]);
    const meta = JSON.parse(metaRaw) as CvMeta;
    return { fileName: meta.fileName, contentType: meta.contentType, bytes };
  } catch {
    return null;
  }
}

async function upload(customerId: string, id: string, file: OnboardCvFile) {
  const admin = createAdminClient();
  if (!admin) return;
  await admin.storage.from('documents').upload(storagePath(customerId, id), file.bytes, { contentType: file.contentType, upsert: true });
  await admin.storage.from('documents').upload(`${storagePath(customerId, id)}.json`, JSON.stringify({ fileName: file.fileName, contentType: file.contentType }), { contentType: 'application/json', upsert: true });
}

async function download(customerId: string, id: string): Promise<OnboardCvFile | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const stored = await admin.storage.from('documents').download(storagePath(customerId, id));
  if (stored.error || !stored.data) return null;
  const metaStored = await admin.storage.from('documents').download(`${storagePath(customerId, id)}.json`);
  let meta: CvMeta = { fileName: 'CV.pdf', contentType: stored.data.type || 'application/pdf' };
  if (!metaStored.error && metaStored.data) {
    try { meta = JSON.parse(await metaStored.data.text()) as CvMeta; } catch { /* keep fallback */ }
  }
  return { fileName: meta.fileName, contentType: meta.contentType, bytes: Buffer.from(await stored.data.arrayBuffer()) };
}

export async function savePendingCv(customerId: string, uploadId: string, file: OnboardCvFile) {
  await writeLocal(customerId, `pending-${uploadId}`, file);
  await upload(customerId, `pending-${uploadId}`, file);
}

export async function attachPendingCv(customerId: string, uploadId: string, personId: string) {
  const file = await readOnboardCv(customerId, `pending-${uploadId}`);
  if (!file) return null;
  await writeLocal(customerId, personId, file);
  await upload(customerId, personId, file);
  return file;
}

export async function readOnboardCv(customerId: string, id: string): Promise<OnboardCvFile | null> {
  return (await readLocal(customerId, id)) ?? (await download(customerId, id));
}
