import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';

export const metadata = { title: 'Invoices' };

export default async function InvoicesPage() {
  await requireMember();
  const demo = hireDemoEnabled();
  return (
    <>
      <PageHeader product="pay" title="Invoices" sub="Weekly invoices in AUD $, with GST shown separately." />
      <section className="card">
        <div className="card-h">Recent invoices</div>
        {demo ? (
          <div className="list-row">
            <div className="grow">
              <b>INV-1042 · week ending 20/12/2026</b>
              <small>Payroll-managed hours · GST shown separately</small>
            </div>
            <div style={{ textAlign: 'right' }}>
              <b>AUD $4,820.00</b>
              <small style={{ display: 'block', color: 'var(--dim)' }}>GST AUD $482.00</small>
            </div>
          </div>
        ) : <div className="pad" style={{ color: 'var(--muted)' }}>No invoices yet.</div>}
      </section>
    </>
  );
}
