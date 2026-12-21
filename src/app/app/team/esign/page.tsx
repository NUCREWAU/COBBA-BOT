import { requireNucrewTeam } from '@/lib/hire/team-gate';
import { readPayMasters } from '@/lib/hire/pay-pack-store';
import { DEMO_CUSTOMER_ID } from '@/lib/hire/demo';
import { PAY_PACK_KINDS, PAY_PACK_LABELS } from '@/lib/hire/pay-pack';

export const metadata = { title: 'E-sign templates' };

export default async function TeamEsignPage() {
  await requireNucrewTeam();
  const masters = await readPayMasters(DEMO_CUSTOMER_ID);
  return (
    <>
      <h1>E-sign templates</h1>
      <p className="setup-copy">Masters used for payroll packs. These stay inside the NUCREW team area.</p>
      <section className="card">
        {PAY_PACK_KINDS.map((kind) => (
          <div key={kind} className="list-row">
            <div className="grow"><b>{PAY_PACK_LABELS[kind]}</b><small>{masters[kind]?.fileName || 'No master uploaded yet'}</small></div>
            <span className={masters[kind] ? 'pill green' : 'pill grey'}>{masters[kind] ? 'Saved' : 'Not saved'}</span>
          </div>
        ))}
      </section>
    </>
  );
}
