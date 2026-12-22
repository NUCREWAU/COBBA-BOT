import { requireMember } from '@/lib/hire/session';
import { getCustomer } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { formatAwstDay, noticeWindow, readBillingOverlay, retentionQuote } from '@/lib/hire/retention';
import { LeaveCobba } from './LeaveCobba';
import { MedicalProviders } from '@/components/hire/MedicalProviders';
import { readPortalState } from '@/lib/hire/portal-state';

export const metadata = { title: 'Settings' };

export default async function Settings() {
  const me = await requireMember();
  const c = await getCustomer(me.customerId);
  const overlay = c ? await readBillingOverlay(me.customerId) : { retention: null, cancellation: null };
  const quote = retentionQuote(overlay.retention?.planTier ?? c?.plan_tier);
  const notice = overlay.cancellation ?? noticeWindow(c?.active_since);
  const state = await readPortalState();
  const rows = [
    { t: 'Users and roles', s: 'Add managers and approvers', tag: me.role === 'admin' ? 'Manage' : 'View', c: 'pill grey' },
    { t: 'Alerts', s: 'SMS, email or both', tag: 'On', c: 'pill green' },
    { t: 'Outlook calendar', s: 'Cross out busy times when booking interviews', tag: c?.ms_tenant_id ? 'Connected' : 'Not connected', c: c?.ms_tenant_id ? 'pill green' : 'pill grey' },
    { t: 'Your ATS', s: 'Optional two-way link', tag: 'Not set up', c: 'pill grey' },
  ];
  const canLeave = me.role === 'admin' || me.role === 'manager';
  const rate = overlay.retention?.discountedMonthlyExGst ?? quote.standardMonthlyExGst;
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
      <MedicalProviders connections={state.medicalProviders} />
      {c && (
        <section className="card pad form-card" id="billing-summary">
          <div className="lab">Billing portal summary</div>
          <p className="setup-copy">{quote.label} · ${rate.toLocaleString('en-AU')} / 4 wks · AUD + GST · billed every 4 weeks{c.billing_on_file ? ` · ${c.billing_on_file}` : ''}.</p>
          {overlay.retention && (
            <div className="banner ok" role="status">
              20% retention rate active. {quote.label} is ${overlay.retention.discountedMonthlyExGst.toLocaleString('en-AU')} per 4 weeks + GST, down from ${overlay.retention.standardMonthlyExGst.toLocaleString('en-AU')} per 4 weeks + GST, effective from {formatAwstDay(overlay.retention.effectiveFrom)} AWST.
            </div>
          )}
          {overlay.cancellation && (
            <div className="banner warn" role="status">
              4 weeks’ notice is in place. Final billing date {formatAwstDay(overlay.cancellation.finalBillingDate)} AWST. Access end date {formatAwstDay(overlay.cancellation.accessEnd)} AWST.
            </div>
          )}
        </section>
      )}
      {canLeave && c && (
        <LeaveCobba
          billingEmail={c.billing_email || me.email}
          alreadyEnding={Boolean(overlay.cancellation || c.cancel_at_period_end)}
          planLabel={quote.label}
          standardMonthlyExGst={quote.standardMonthlyExGst}
          discountedMonthlyExGst={quote.discountedMonthlyExGst}
          effectiveFromLabel={formatAwstDay(noticeWindow(c.active_since).noticeAt)}
          finalBillingLabel={formatAwstDay(notice.finalBillingDate)}
          accessEndLabel={formatAwstDay(notice.accessEnd)}
          retentionActive={Boolean(overlay.retention)}
          retentionSummary={overlay.retention ? `${quote.label} is on the 20% retention rate: $${overlay.retention.discountedMonthlyExGst.toLocaleString('en-AU')} per 4 weeks + GST from ${formatAwstDay(overlay.retention.effectiveFrom)} AWST.` : null}
        />
      )}
    </>
  );
}
