import 'server-only';

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createAdminClient } from '@/lib/supabase/admin';
import { PAY_PACK_KINDS, type PayMasterMeta, type PayPackKind, type PayPackSend, type PaySignRecord } from './pay-pack';

type MasterIndex = Partial<Record<PayPackKind, PayMasterMeta>>;
type PackIndex = Record<string, Partial<Record<PayPackKind, PayPackSend>>>;

function safeId(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) || 'anon';
}

function masterDisk(customerId: string, kind: PayPackKind) {
  return `/tmp/cobba-pay-masters/${safeId(customerId)}/${kind}`;
}

function masterIndexDisk(customerId: string) {
  return `/tmp/cobba-pay-masters/${safeId(customerId)}/index.json`;
}

function packIndexDisk(customerId: string) {
  return `/tmp/cobba-pay-packs/${safeId(customerId)}/index.json`;
}

function packPdfDisk(customerId: string, token: string) {
  return `/tmp/cobba-pay-packs/${safeId(customerId)}/${safeId(token)}.pdf`;
}

function signDisk() {
  return '/tmp/cobba-pay-sign.json';
}

async function readJson<T>(path: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(path, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(path: string, value: unknown) {
  await mkdir(path.slice(0, path.lastIndexOf('/')), { recursive: true });
  await writeFile(path, JSON.stringify(value));
}

async function upload(path: string, body: Buffer | string, contentType: string) {
  const admin = createAdminClient();
  if (!admin) return;
  await admin.storage.from('documents').upload(path, body, { contentType, upsert: true });
}

async function download(path: string) {
  const admin = createAdminClient();
  if (!admin) return null;
  const stored = await admin.storage.from('documents').download(path);
  if (stored.error || !stored.data) return null;
  return Buffer.from(await stored.data.arrayBuffer());
}

export async function readPayMasters(customerId: string): Promise<MasterIndex> {
  const local = await readJson<MasterIndex | null>(masterIndexDisk(customerId), null);
  if (local) return local;
  const stored = await download(`pay-masters/${safeId(customerId)}/index.json`);
  if (!stored) return {};
  try {
    const parsed = JSON.parse(stored.toString('utf8')) as MasterIndex;
    await writeJson(masterIndexDisk(customerId), parsed);
    return parsed;
  } catch {
    return {};
  }
}

export async function writePayMaster(customerId: string, kind: PayPackKind, bytes: Buffer, meta: PayMasterMeta) {
  const path = masterDisk(customerId, kind);
  await mkdir(`/tmp/cobba-pay-masters/${safeId(customerId)}`, { recursive: true });
  await writeFile(path, bytes);
  const index = { ...(await readPayMasters(customerId)), [kind]: meta };
  await writeJson(masterIndexDisk(customerId), index);
  await upload(`pay-masters/${safeId(customerId)}/${kind}`, bytes, meta.contentType);
  await upload(`pay-masters/${safeId(customerId)}/index.json`, JSON.stringify(index), 'application/json');
}

export async function readPayMasterFile(customerId: string, kind: PayPackKind) {
  const stored = await download(`pay-masters/${safeId(customerId)}/${kind}`);
  if (stored) return stored;
  try {
    return await readFile(masterDisk(customerId, kind));
  } catch {
    return null;
  }
}

export async function readPayPacks(customerId: string): Promise<PackIndex> {
  const local = await readJson<PackIndex | null>(packIndexDisk(customerId), null);
  if (local) return local;
  const stored = await download(`pay-packs/${safeId(customerId)}/index.json`);
  if (!stored) return {};
  try {
    const parsed = JSON.parse(stored.toString('utf8')) as PackIndex;
    await writeJson(packIndexDisk(customerId), parsed);
    return parsed;
  } catch {
    return {};
  }
}

export async function writePayPackSend(customerId: string, workerId: string, kind: PayPackKind, send: PayPackSend) {
  const index = await readPayPacks(customerId);
  index[workerId] = { ...(index[workerId] ?? {}), [kind]: send };
  await writeJson(packIndexDisk(customerId), index);
  await upload(`pay-packs/${safeId(customerId)}/index.json`, JSON.stringify(index), 'application/json');
}

export async function writePayPackPdf(customerId: string, token: string, bytes: Buffer) {
  await mkdir(`/tmp/cobba-pay-packs/${safeId(customerId)}`, { recursive: true });
  await writeFile(packPdfDisk(customerId, token), bytes);
  await upload(`pay-packs/${safeId(customerId)}/${safeId(token)}.pdf`, bytes, 'application/pdf');
}

export async function readPayPackPdf(customerId: string, token: string) {
  const stored = await download(`pay-packs/${safeId(customerId)}/${safeId(token)}.pdf`);
  if (stored) return stored;
  try {
    return await readFile(packPdfDisk(customerId, token));
  } catch {
    return null;
  }
}

async function readSignStore(): Promise<Record<string, PaySignRecord>> {
  const local = await readJson<Record<string, PaySignRecord> | null>(signDisk(), null);
  if (local) return local;
  const stored = await download('pay-packs/sign-index.json');
  if (!stored) return {};
  try {
    const parsed = JSON.parse(stored.toString('utf8')) as Record<string, PaySignRecord>;
    await writeFile(signDisk(), JSON.stringify(parsed));
    return parsed;
  } catch {
    return {};
  }
}

async function writeSignStore(store: Record<string, PaySignRecord>) {
  await writeFile(signDisk(), JSON.stringify(store));
  await upload('pay-packs/sign-index.json', JSON.stringify(store), 'application/json');
}

export async function writePaySignRecord(record: PaySignRecord) {
  const store = await readSignStore();
  store[record.token] = record;
  await writeSignStore(store);
}

export async function readPaySignRecord(token: string) {
  if (!/^[a-zA-Z0-9_-]{16,80}$/.test(token)) return null;
  const store = await readSignStore();
  return store[token] ?? null;
}

export function masterReady(masters: MasterIndex) {
  return PAY_PACK_KINDS.filter((kind) => masters[kind]);
}
