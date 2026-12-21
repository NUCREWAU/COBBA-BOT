import { requireNucrewTeam } from '@/lib/hire/team-gate';
import { PayRatesBoard } from '@/components/hire/PayRatesBoard';
import { readRateCard } from '@/lib/pay/rate-store';

export const metadata = { title: 'Pay rates by state' };

export default async function PayRatesPage() {
  await requireNucrewTeam();
  const [current, prior] = await Promise.all([readRateCard('2026-27'), readRateCard('2025-26')]);
  return (
    <>
      <h1>Pay rates by state</h1>
      <p className="setup-copy">Edit the on-cost rows for every state. Saved quotes keep the rates they were approved with.</p>
      <PayRatesBoard cards={{ '2026-27': current, '2025-26': prior }} />
    </>
  );
}
