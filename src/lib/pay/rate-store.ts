import 'server-only';

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createAdminClient } from '@/lib/supabase/admin';
import { defaultRateCard, isPayFy, type PayFy, type RateCard } from './oncosts';

function diskPath(fy: PayFy) {
  return `/tmp/cobba-pay-rates/${fy}.json`;
}

function asCard(value: unknown, fy: PayFy): RateCard {
  const fallback = defaultRateCard(fy);
  if (!value || typeof value !== 'object') return fallback;
  const row = value as Partial<RateCard>;
  return {
    fy,
    marginPct: Number(row.marginPct) > 0 ? Number(row.marginPct) : fallback.marginPct,
    std: { ...fallback.std, ...(row.std ?? {}) },
    states: { ...fallback.states, ...(row.states ?? {}) },
  };
}

export async function readRateCard(fy: PayFy): Promise<RateCard> {
  const { hireDemoEnabled } = await import('@/lib/hire/demo-flag');
  if (!hireDemoEnabled()) {
    const admin = createAdminClient();
    if (admin) {
      const { data, error } = await admin.from('pay_rate_cards').select('fy, margin_pct, rates').eq('fy', fy).maybeSingle();
      if (!error && data) {
        const rates = (data.rates ?? {}) as Partial<RateCard>;
        return asCard({ ...rates, marginPct: Number(data.margin_pct), fy }, fy);
      }
    }
  }
  try {
    return asCard(JSON.parse(await readFile(diskPath(fy), 'utf8')), fy);
  } catch {
    return defaultRateCard(fy);
  }
}

export async function writeRateCard(card: RateCard) {
  if (!isPayFy(card.fy)) throw new Error('Choose a financial year.');
  await mkdir('/tmp/cobba-pay-rates', { recursive: true });
  await writeFile(diskPath(card.fy), JSON.stringify(card));
  const { hireDemoEnabled } = await import('@/lib/hire/demo-flag');
  if (hireDemoEnabled()) return;
  const admin = createAdminClient();
  if (!admin) return;
  await admin.from('pay_rate_cards').upsert({
    fy: card.fy,
    margin_pct: card.marginPct,
    rates: { std: card.std, states: card.states, marginPct: card.marginPct, fy: card.fy },
    updated_at: new Date().toISOString(),
  });
}
