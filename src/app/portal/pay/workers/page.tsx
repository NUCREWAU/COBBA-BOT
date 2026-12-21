import { requireMember } from '@/lib/hire/session';
import { requireNucrewTeam } from '@/lib/hire/team-gate';
import { PageHeader } from '@/components/hire/PageHeader';
import { PayrollReadyBoard } from '@/components/hire/PayrollReadyBoard';
import { fmtDate } from '@/lib/hire/format';
import { readPortalState } from '@/lib/hire/portal-state';
import { PAYROLL_DOC_KINDS, type PayPackSend, type PayrollDocKind } from '@/lib/hire/pay-pack';
import { readPayPacks, writePayPackSend } from '@/lib/hire/pay-pack-store';
import { ensurePayrollTemplates } from '@/lib/hire/payroll-templates';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { assessAward } from '@/lib/pay/modern-awards';

export default async function PayWorkersPage() {
  await requireNucrewTeam();
  const me = await requireMember();
  const [state, masters] = await Promise.all([readPortalState(), ensurePayrollTemplates(me.customerId)]);
  let packs = await readPayPacks(me.customerId);
  if (hireDemoEnabled()) {
    const signedAt = '2026-12-20T02:00:00.000Z';
    const row = packs['pay-morgan'] ?? {};
    let changed = false;
    for (const kind of PAYROLL_DOC_KINDS) {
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
    const award = quote?.awardCheck ?? (quote ? assessAward({ role: worker.role, payRate: quote.hourlyRate, rateStructure: quote.rateStructure }) : assessAward({ role: worker.role, payRate: Number((worker.rate || '').replace(/[^0-9.]/g, '')) || 0 }));
    const row = packs[worker.id] ?? {};
    const signed = PAYROLL_DOC_KINDS.every((kind) => row[kind]?.status === 'signed');
    const ready = signed && Boolean(worker.placementConfirmed) && Boolean(worker.astuteReady);
    return {
      id: worker.id,
      name: worker.name,
      role: worker.role,
      site: worker.site,
      start: worker.startDate ? fmtDate(worker.startDate, 'Australia/Perth') : '',
      rate: (worker.rate || '').replace(/^AUD\s*/, ''),
      placementConfirmed: Boolean(worker.placementConfirmed),
      astuteReady: Boolean(worker.astuteReady),
      ready,
      award,
    };
  });
  const packView = Object.fromEntries(Object.entries(packs).map(([id, row]) => [id, row as Partial<Record<PayrollDocKind, PayPackSend>>]));
  return (
    <>
      <PageHeader product="pay" title="Payroll ready" sub="Accepted workers, payroll documents, and the NUCREW sign-off. Clients never see this tab." />
      {workers.length === 0 && <section className="card pad">No accepted workers yet.</section>}
      <PayrollReadyBoard workers={workers} masters={masters} packs={packView} />
    </>
  );
}
