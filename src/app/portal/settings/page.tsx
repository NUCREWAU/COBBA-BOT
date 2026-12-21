import { requireMember } from '@/lib/hire/session';
import { getCustomer } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { fmtDate } from '@/lib/hire/format';
import { LeaveCobba } from './LeaveCobba';

export const metadata = { title: 'Settings' };

export default async function Settings() {
  const me = await requireMember();
  const c = await getCustomer(me.customerId);
  const rows = [
    { t: 'Users and roles', s: 'Add managers and approvers', tag: me.role === 'admin' ? 'Manage' : 'View', c: 'pill grey' },
    { t: 'Alerts', s: 'SMS, email or both', tag: 'On', c: 'pill green' },
    { t: 'Outlook calendar', s: 'Cross out busy times when booking interviews', tag: c?.ms_tenant_id ? 'Connected' : 'Not connected', c: c?.ms_tenant_id ? 'pill green' : 'pill grey' },
    { t: 'Your ATS', s: 'Optional two-way link', tag: 'Not set up', c: 'pill grey' },
  ];
  const canLeave = me.role === 'admin' || me.role === 'manager';
  return (
    <>
      <PageHeader kicker="Settings" title="Settings" sub="Your users, alerts and connections." />
      <div className="cols">
        <section className="card c2">
          <div className="card-h">Settings</div>
          {rows.map((r) => <div key={r.t} className="list-row"><div className="grow"><b>{r.t}</b><small>{r.s}</small></div><span className={r.c}>{r.tag}</span></div>)}
        </section>
        <section className="card c1 pad"><div className="lab">Privacy</div><div className="ticks"><div>Data stored in Australia</div><div>Every action logged</div></div></section>
      </div>
      {canLeave && c && (
        <LeaveCobba
          billingEmail={c.billing_email || me.email}
          alreadyEnding={!!c.cancel_at_period_end}
          periodEndLabel={c.current_period_end ? fmtDate(c.current_period_end) : null}
        />
      )}
    </>
  );
}
