import 'server-only';

import { createHash, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createAdminClient } from '@/lib/supabase/admin';
import { hireDemoEnabled } from './demo-flag';
import { discountStatusLabel, type AppliedDiscountView } from './discount-view';

type DiscountDefinition = {
  codeHash: string;
  discountPercent: number;
  label: string;
};

type StoredDiscount = DiscountDefinition & { appliedAt: string };

const PARTNER_DISCOUNT: DiscountDefinition = {
  codeHash: 'c334a2af33483f7d747d10e1666b338e260f7b4b8506702b0e238887f167f4fd',
  discountPercent: 100,
  label: 'NUCREW Partner — 100% off',
};

function safeId(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) || 'anon';
}

function diskPath(customerId: string) {
  return `/tmp/cobba-customer-discount/${safeId(customerId)}.json`;
}

function storagePath(customerId: string) {
  return `customer-discounts/${safeId(customerId)}.json`;
}

export function hashDiscountCode(code: string) {
  return createHash('sha256').update(code, 'utf8').digest('hex');
}

function hashesMatch(left: string, right: string) {
  const a = Buffer.from(left, 'hex');
  const b = Buffer.from(right, 'hex');
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
}

function viewOf(discount: DiscountDefinition): AppliedDiscountView {
  return {
    discountPercent: discount.discountPercent,
    label: discount.label,
    statusLabel: discountStatusLabel(discount.discountPercent),
  };
}

async function storedCodes(): Promise<DiscountDefinition[]> {
  const admin = createAdminClient();
  if (!admin) return [];
  const { data, error } = await admin
    .from('discount_codes')
    .select('code_hash, discount_percent, label, active')
    .eq('active', true);
  if (error || !data) return [];
  return data.flatMap((row) => {
    const codeHash = String(row.code_hash ?? '');
    const discountPercent = Number(row.discount_percent);
    const label = String(row.label ?? '').trim();
    if (!/^[a-f0-9]{64}$/.test(codeHash) || !Number.isFinite(discountPercent) || discountPercent < 1 || discountPercent > 100 || !label) return [];
    return [{ codeHash, discountPercent: Math.round(discountPercent), label }];
  });
}

export async function findDiscountCode(code: string): Promise<DiscountDefinition | null> {
  const submitted = code.trim();
  if (!submitted || submitted.length > 120) return null;
  const submittedHash = hashDiscountCode(submitted);
  const candidates = [PARTNER_DISCOUNT, ...(await storedCodes())];
  return candidates.find((candidate) => hashesMatch(candidate.codeHash, submittedHash)) ?? null;
}

async function readDisk(customerId: string): Promise<StoredDiscount | null> {
  try {
    const parsed = JSON.parse(await readFile(diskPath(customerId), 'utf8')) as StoredDiscount;
    if (!parsed?.codeHash || !parsed.discountPercent || !parsed.label) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function writeDisk(customerId: string, discount: StoredDiscount | null) {
  await mkdir('/tmp/cobba-customer-discount', { recursive: true });
  await writeFile(diskPath(customerId), JSON.stringify(discount));
}

export async function readAppliedDiscount(customerId: string): Promise<AppliedDiscountView | null> {
  const local = await readDisk(customerId);
  if (local) return viewOf(local);
  if (hireDemoEnabled()) return null;
  const admin = createAdminClient();
  if (!admin) return null;
  const stored = await admin.storage.from('documents').download(storagePath(customerId));
  if (stored.error || !stored.data) return null;
  try {
    const parsed = JSON.parse(await stored.data.text()) as StoredDiscount;
    if (!parsed?.codeHash || !parsed.discountPercent || !parsed.label) return null;
    await writeDisk(customerId, parsed);
    return viewOf(parsed);
  } catch {
    return null;
  }
}

export async function readAppliedDiscountRecord(customerId: string): Promise<StoredDiscount | null> {
  const local = await readDisk(customerId);
  if (local) return local;
  if (hireDemoEnabled()) return null;
  const admin = createAdminClient();
  if (!admin) return null;
  const stored = await admin.storage.from('documents').download(storagePath(customerId));
  if (stored.error || !stored.data) return null;
  try {
    const parsed = JSON.parse(await stored.data.text()) as StoredDiscount;
    if (!parsed?.codeHash || !parsed.discountPercent) return null;
    await writeDisk(customerId, parsed);
    return parsed;
  } catch {
    return null;
  }
}

async function persist(customerId: string, discount: StoredDiscount | null) {
  await writeDisk(customerId, discount);
  if (hireDemoEnabled()) return;
  const admin = createAdminClient();
  if (!admin) return;
  const payload = JSON.stringify(discount);
  await admin.storage.from('documents').upload(storagePath(customerId), payload, { contentType: 'application/json', upsert: true });
  await admin.from('customers').update({
    discount_percent: discount?.discountPercent ?? null,
    discount_label: discount?.label ?? null,
  }).eq('id', customerId);
}

export async function applyDiscountCode(customerId: string, code: string) {
  const match = await findDiscountCode(code);
  if (!match) return null;
  const stored: StoredDiscount = { ...match, appliedAt: new Date().toISOString() };
  await persist(customerId, stored);
  return viewOf(stored);
}

export async function clearAppliedDiscount(customerId: string) {
  await persist(customerId, null);
}
