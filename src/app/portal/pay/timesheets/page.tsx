import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { astutePayrollUrl, readPortalState } from '@/lib/hire/portal-state';

export const metadata = { title: 'Timesheets' };

export default async function TimesheetsPage() {
  await requireMember();
  const state = await readPortalState();
  const approved = state.offers.find((offer) => offer.status === 'approved' && offer.timesheetApprover);
  const astuteUrl = astutePayrollUrl();
  return (
    <>
      <PageHeader product="pay" title="Timesheets" sub="Weekly timesheets are submitted online in Astute Payroll every Monday morning by 10:00am AWST." />
      <section className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="lab" style={{ color: 'var(--pay)' }}>Monday 10:00am AWST</div>
        <p style={{ margin: 0, color: 'var(--soft)', lineHeight: 1.5 }}>Weekly timesheets are submitted online in Astute Payroll every Monday morning by 10:00am AWST, and approved online by the client’s designated Timesheet Approver. No phone calls.</p>
        <a href={astuteUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--pay)', wordBreak: 'break-all' }}>{astuteUrl}</a>
        {approved?.timesheetApprover ? (
          <p style={{ margin: 0 }}>Timesheet Approver: <b>{approved.timesheetApprover.name}</b> · {approved.timesheetApprover.email} · {approved.timesheetApprover.mobile}</p>
        ) : (
          <p style={{ margin: 0, color: 'var(--muted)' }}>Approve an offer to save the Timesheet Approver who will approve timesheets online.</p>
        )}
        <a href={astuteUrl} className="btn primary" target="_blank" rel="noopener noreferrer" style={{ alignSelf: 'flex-start' }}>Open Astute Payroll</a>
      </section>
    </>
  );
}
