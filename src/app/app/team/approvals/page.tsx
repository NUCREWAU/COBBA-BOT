import { requireNucrewTeam } from '@/lib/hire/team-gate';
import { getCustomer } from '@/lib/hire/data';
import { DEMO_CUSTOMER_ID } from '@/lib/hire/demo';

export const metadata = { title: 'Customer approvals' };

export default async function ApprovalsPage() {
  await requireNucrewTeam();
  const customer = await getCustomer(DEMO_CUSTOMER_ID);
  return (
    <>
      <h1>Customer approvals</h1>
      <section className="card pad">
        <b>{customer?.name ?? 'Customer'}</b>
        <p className="setup-copy">Account status: {customer?.approval_status === 'approved' ? 'Approved' : 'Waiting for approval'}.</p>
      </section>
    </>
  );
}
