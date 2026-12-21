import { redirect } from 'next/navigation';
import { nucrewTeamActor } from '@/lib/hire/team-gate';

export default async function PayQueueRedirect() {
  const actor = await nucrewTeamActor();
  redirect(actor ? '/app/team/payroll' : '/portal/pay/workers');
}
