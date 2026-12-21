import { requireMember } from '@/lib/hire/session';
import { getCustomer, getSites } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { Stats } from '@/components/hire/Stats';
import { fmtDate } from '@/lib/hire/format';

export const metadata = { title: 'Customer set-up' };

export default async function Setup() {
  const me = await requireMember();
  const [c, sites] = await Promise.all([getCustomer(me.customerId), getSites(me.customerId)]);
  if (!c) return null;
  const rows = [
    { t: 'Company details', s: c.abn ? `ABN ${c.abn}` : 'ABN, address, contact', done: !!c.abn },
    { t: 'Sites and workplaces', s: sites.map((x) => x.name).join(', ') || 'Add your sites', done: sites.length > 0 },
    { t: 'Billing', s: c.billing_on_file ? `${c.billing_on_file} on file, for SEEK ads` : 'Card or bank account on file, for SEEK ads', done: !!c.billing_on_file },
    { t: 'Terms of business', s: c.terms_signed_on ? `Signed ${fmtDate(c.terms_signed_on, me.timezone)}` : 'Read and sign', done: !!c.terms_signed_on },
    { t: 'Your brand', s: 'Logo and colours for candidate forms and ads', done: !!c.brand_logo_url },
    { t: 'Cobba Pay credit application', s: 'Credit check and insurance', done: c.setup_credit_application_done },
  ];
  const done = rows.filter((r) => r.done).length;
  return (
    <>
      <PageHeader kicker="Customer set-up" title="Customer set-up" sub="Do this once. Cobba uses it for every job." />
      <Stats items={[
        { n: `${done}/6`, label: 'steps done', colour: 'var(--green)' },
        { n: sites.length, label: 'sites saved' },
        { n: c.billing_on_file ?? '—', label: 'on file' },
        { n: c.ms_tenant_id ? 'Linked' : 'Optional', label: 'Outlook calendar' },
      ]} />
      <div className="cols">
        <section className="card c2">
          <div className="card-h">Set-up checklist</div>
          {rows.map((r) => (
            <div key={r.t} className="list-row"><div className="grow"><b>{r.t}</b><small>{r.s}</small></div><span className={r.done ? 'pill green' : 'pill orange'}>{r.done ? 'Done' : 'To do'}</span></div>
          ))}
        </section>
        <section className="card c1 pad">
          <div className="lab" style={{ color: 'var(--orange)' }}>Why it matters</div>
          <div className="ticks"><div>Saved sites and rosters pre-fill every new job</div><div>Your logo goes on candidate forms and SEEK ads</div><div>Billing on file means ads go live without waiting</div></div>
        </section>
      </div>
    </>
  );
}
