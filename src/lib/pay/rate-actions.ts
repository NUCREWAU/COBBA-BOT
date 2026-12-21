'use server';

import { revalidatePath } from 'next/cache';
import { requireNucrewTeam } from '@/lib/hire/team-gate';
import { AU_STATES, isPayFy, type RateCard } from './oncosts';
import { writeRateCard } from './rate-store';

export async function savePayRates(form: FormData) {
  await requireNucrewTeam();
  const fy = String(form.get('fy') ?? '');
  if (!isPayFy(fy)) return { error: 'Choose a financial year.' };
  const num = (name: string) => Number(form.get(name) ?? 0);
  const card: RateCard = {
    fy,
    marginPct: num('marginPct'),
    std: {
      super: num('super'),
      workersComp: num('workersComp'),
      dvLeave: num('dvLeave'),
      finance: num('finance'),
      admin: num('admin'),
    },
    states: Object.fromEntries(AU_STATES.map((state) => [state, {
      payrollTax: num(`${state}-payrollTax`),
      lsl: num(`${state}-lsl`),
      mentalHealth: num(`${state}-mentalHealth`),
      covid: num(`${state}-covid`),
    }])) as RateCard['states'],
  };
  await writeRateCard(card);
  revalidatePath('/app/team/rates');
}
