import 'server-only';

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createAdminClient } from '@/lib/supabase/admin';
import { hireDemoEnabled } from './demo-flag';
import { isPlanTier, PLAN_TIERS, type PlanTier } from './plans';

export type RetentionOffer = {
  percent: 20;
  planTier: PlanTier;
  standardMonthlyExGst: number;
  discountedMonthlyExGst: number;
  effectiveFrom: string;
  acceptedAt: string;
};

export type CancellationNotice = {
  noticeAt: string;
  finalBillingDate: string;
  accessEnd: string;
  reason: string;
  feedback: string;
};

export type BillingOverlay = {
  retention: RetentionOffer | null;
  cancellation: CancellationNotice | null;
};

const EMPTY: BillingOverlay = { retention: null, cancellation: null };

function safeId(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) || 'anon';
}

function diskPath(customerId: string) {
  return `/tmp/cobba-billing-overlay/${safeId(customerId)}.json`;
}

export function awstYmd(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Perth', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

export function formatAwstDay(ymd: string) {
  const [year, month, day] = ymd.split('-');
  return `${day}/${month}/${year}`;
}

export function addDaysYmd(ymd: string, days: number) {
  const [year, month, day] = ymd.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export function ymdFromIso(value: string | null | undefined) {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return awstYmd(date);
}

export function retentionQuote(planTier: string | null | undefined) {
  const tier: PlanTier = isPlanTier(planTier) ? planTier : 'silver';
  const standard = PLAN_TIERS[tier].monthlyExGst;
  return {
    planTier: tier,
    label: PLAN_TIERS[tier].label,
    standardMonthlyExGst: standard,
    discountedMonthlyExGst: Math.round(standard * 0.8),
  };
}

/** 4-week notice from today AWST. Final billing is the last 4-week charge on or before access ends. */
export function noticeWindow(activeSince: string | null | undefined, now = new Date()) {
  const noticeAt = awstYmd(now);
  const accessEnd = addDaysYmd(noticeAt, 28);
  const start = ymdFromIso(activeSince) ?? noticeAt;
  let cursor = start;
  let finalBillingDate = start <= noticeAt ? start : noticeAt;
  while (cursor <= accessEnd) {
    finalBillingDate = cursor;
    cursor = addDaysYmd(cursor, 28);
  }
  return { noticeAt, accessEnd, finalBillingDate };
}

export function accessEndIso(ymd: string) {
  return `${ymd}T15:59:59.000Z`;
}

export async function readBillingOverlay(customerId: string): Promise<BillingOverlay> {
  try {
    return { ...EMPTY, ...(JSON.parse(await readFile(diskPath(customerId), 'utf8')) as BillingOverlay) };
  } catch {
    // Fall through to shared storage.
  }
  // Demo preview stays on the local overlay so a leftover shared cancellation cannot mark an active account as leaving.
  if (hireDemoEnabled()) return EMPTY;
  const admin = createAdminClient();
  if (!admin) return EMPTY;
  const stored = await admin.storage.from('documents').download(`billing-overlay/${safeId(customerId)}.json`);
  if (stored.error || !stored.data) return EMPTY;
  try {
    const parsed = JSON.parse(await stored.data.text()) as BillingOverlay;
    await mkdir('/tmp/cobba-billing-overlay', { recursive: true });
    await writeFile(diskPath(customerId), JSON.stringify(parsed));
    return { ...EMPTY, ...parsed };
  } catch {
    return EMPTY;
  }
}

export async function writeBillingOverlay(customerId: string, overlay: BillingOverlay) {
  const payload = JSON.stringify(overlay);
  await mkdir('/tmp/cobba-billing-overlay', { recursive: true });
  await writeFile(diskPath(customerId), payload);
  if (hireDemoEnabled()) return;
  const admin = createAdminClient();
  if (!admin) return;
  await admin.storage.from('documents').upload(`billing-overlay/${safeId(customerId)}.json`, payload, { contentType: 'application/json', upsert: true });
}
