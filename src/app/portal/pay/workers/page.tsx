import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { nucrewTeamActor } from '@/lib/hire/team-gate';
import { PageHeader } from '@/components/hire/PageHeader';
import { PayrollReadyBoard } from '@/components/hire/PayrollReadyBoard';
import { fmtDate } from '@/lib/hire/format';
import { astutePayrollUrl, readPortalState } from '@/lib/hire/portal-state';
import { PAY_PACK_KINDS, type PayPackSend, type PayPackKind } from '@/lib/hire/pay-pack';
import { readPayPacks, writePayPackSend } from '@/lib/hire/pay-pack-store';
import { ensurePayrollTemplates } from '@/lib/hire/payroll-templates';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { assessAward } from '@/lib/pay/modern-awards';

export default async function PayWorkersPage({ searchParams }: { searchParams: Promise<{ approved?: string }> }) {
  const staff = Boolean(await nucrewTeamActor());
  if (!staff) {
    return (
      <>
        <PageHeader product="pay" title="Pay overview" sub="Offers go to the COBBA team for approval." />
        <section className="card pad">
          <p>Payroll setup is handled by the COBBA team after an offer is approved.</p>
          <Link href="/portal/pay" className="btn primary">Back to Pay overview</Link>
        </section>
      </>
    );
  }
  const me = await requireMember();
  const query = await searchParams;
  const [state, masters] = await Promise.all([readPortalState(), ensurePayrollTemplates(me.customerId)]);
  let packs = await readPayPacks(me.customerId);
  if (hireDemoEnabled()) {
    const signedAt = '2026-12-20T02:00:00.000Z';
    const row = packs['pay-morgan'] ?? {};
    let changed = false;
    for (const kind of PAY_PACK_KINDS) {
      if (row[kind]) continue;
      const send: PayPackSend = { token: '', status: 'signed', sentAt: signedAt, signedAt, to: 'morgan.p@example.com' };
      await writePayPackSend(me.customerId, 'pay-morgan', kind, send);
      changed = true;
    }
    if (changed) packs = await readPayPacks(me.customerId);
  }
  const workers = state.payWorkers.map((worker) => {
    const offer = state.offers.find((row) => row.workerId === worker.id || row.name === worker.name);
    const quote = offer?.quote;
    const award = quote?.awardCheck ?? (quote ? assessAward({ role: worker.role, payRate: quote.hourlyRate, rateStructure: quote.rateStructure, code: quote.awardId, classificationId: quote.awardClassificationId }) : assessAward({ role: worker.role, payRate: Number((worker.rate || '').replace(/[^0-9.]/g, '')) || 0 }));
    const row = packs[worker.id] ?? {};
    const signed = PAY_PACK_KINDS.every((kind) => row[kind]?.status === 'signed');
    const ready = signed && Boolean(worker.placementConfirmed);
    const preview = [
      worker.name,
      worker.email || 'Email to be confirmed',
      worker.mobile || 'Mobile to be confirmed',
      worker.role,
      worker.site,
      worker.startDate ? `start ${fmtDate(worker.startDate, 'Australia/Perth')}` : 'Start to be confirmed',
      quote?.awardLabel || worker.awardLabel || `${award.title} · ${award.classification}`,
      (worker.rate || '').replace(/^AUD\s*/, '') || 'Pay rate as quoted',
    ].join(' · ');
    return {
      id: worker.id,
      name: worker.name,
      role: worker.role,
      site: worker.site,
      start: worker.startDate ? fmtDate(worker.startDate, 'Australia/Perth') : '',
      rate: (worker.rate || '').replace(/^AUD\s*/, ''),
      email: worker.email || '',
      mobile: worker.mobile || '',
      awardLabel: quote?.awardLabel || worker.awardLabel || '',
      placementConfirmed: Boolean(worker.placementConfirmed),
      ready,
      award,
      letterPreview: preview,
      contractPreview: preview,
    };
  });
  const packView = Object.fromEntries(Object.entries(packs).map(([id, row]) => [id, row as Partial<Record<PayPackKind, PayPackSend>>]));
  return (
    <>
      <PageHeader product="pay" title="Payroll ready" sub="Approved workers move here for the COBBA team checklist." />
      {query.approved === '1' && <div className="banner ok" role="status">Offer approved. The worker is now in Payroll ready, and the letter of offer and employment contract invites have been recorded.</div>}
      {workers.length === 0 && <section className="card pad">No approved workers yet.</section>}
      <PayrollReadyBoard workers={workers} masters={masters} packs={packView} astuteUrl={astutePayrollUrl()} />
    </>
  );
}
