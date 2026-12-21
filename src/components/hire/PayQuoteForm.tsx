'use client';

import { useMemo, useState } from 'react';
import { submitQuote, type PayFormState } from '@/lib/hire/pay-actions';
import { LOCKED_QUOTE_TERMS, MODERN_AWARD_SUGGESTIONS, PO_FREQUENCIES, type RateStructure } from '@/lib/hire/payroll-costs';
import { AU_STATES, calculateCharge, type AuState, type RateCard } from '@/lib/pay/oncosts';
import type { SupervisorContact, SupervisorPair } from '@/lib/hire/supervisors';
import { ChargeRatePanel } from '@/components/hire/ChargeRatePanel';
import { useActionState } from 'react';

export type SiteSupervisors = { site: string; supervisor1: SupervisorContact | null; supervisor2: SupervisorContact | null };
export type ReadyWorker = { id: string; name: string; role: string; site: string; rate: string };

function pairForSite(site: string, defaults: SupervisorPair, sites: SiteSupervisors[]): SupervisorPair {
  const match = sites.find((row) => row.site.trim().toLowerCase() === site.trim().toLowerCase());
  return {
    supervisor1: match?.supervisor1?.name ? match.supervisor1 : defaults.supervisor1,
    supervisor2: match?.supervisor2?.name ? match.supervisor2 : defaults.supervisor2,
  };
}

export function PayQuoteForm(props: {
  canEdit: boolean;
  accountApproved: boolean;
  defaults: SupervisorPair;
  siteSupervisors: SiteSupervisors[];
  accounts: { name: string; email: string; phone: string };
  workers: ReadyWorker[];
  card: RateCard;
}) {
  const [state, action, pending] = useActionState<PayFormState, FormData>(submitQuote, {});
  const first = props.workers[0];
  const [workerId, setWorkerId] = useState(first?.id ?? '');
  const selected = props.workers.find((worker) => worker.id === workerId) ?? first;
  const [site, setSite] = useState(selected?.site || 'Site A');
  const [auState, setAuState] = useState<AuState>('WA');
  const [awardName, setAwardName] = useState<string>(MODERN_AWARD_SUGGESTIONS[0]);
  const [rateStructure, setRateStructure] = useState<RateStructure>('casual-flat');
  const [hourlyRate, setHourlyRate] = useState(selected?.rate.replace(/[^0-9.]/g, '') || '65');
  const [poRequired, setPoRequired] = useState<'yes' | 'no'>('no');
  const [agree, setAgree] = useState(false);
  const initial = pairForSite(site, props.defaults, props.siteSupervisors);
  const [supervisor1, setSupervisor1] = useState(initial.supervisor1);
  const [supervisor2, setSupervisor2] = useState(initial.supervisor2);
  const quote = useMemo(() => calculateCharge({ base: Number(hourlyRate) || 0, state: auState, card: props.card }), [hourlyRate, auState, props.card]);

  function pickWorker(id: string) {
    const worker = props.workers.find((row) => row.id === id);
    setWorkerId(id);
    if (!worker) return;
    setSite(worker.site);
    const amount = worker.rate.replace(/[^0-9.]/g, '');
    if (amount) setHourlyRate(amount);
    const pair = pairForSite(worker.site, props.defaults, props.siteSupervisors);
    setSupervisor1(pair.supervisor1);
    setSupervisor2(pair.supervisor2);
  }

  return (
    <div className="quote-layout">
      <form action={action} className="card pad quote-form">
        {state.error && <div className="banner err" role="alert">{state.error}</div>}
        {!props.accountApproved && <div className="banner warn">Customer set-up must be approved before this offer can move to Pending.</div>}
        <div className="lab" style={{ color: 'var(--pay)' }}>Enter an offer</div>
        <p className="setup-copy">Pick a worker who is Ready to start in Cobba Onboard. You approve one all-inclusive charge rate per hour.</p>
        <input type="hidden" name="workerId" value={selected?.id ?? ''} />
        <input type="hidden" name="workerName" value={selected?.name ?? ''} />
        <input type="hidden" name="role" value={selected?.role ?? ''} />
        <input type="hidden" name="site" value={site} />
        <label className="fld"><span>Ready to start worker</span>
          <select value={workerId} onChange={(event) => pickWorker(event.target.value)} required disabled={!props.canEdit || props.workers.length === 0}>
            {props.workers.length === 0 && <option value="">No worker is Ready to start yet</option>}
            {props.workers.map((worker) => <option key={worker.id} value={worker.id}>{worker.name} · {worker.role} · {worker.site} · 27 of 27</option>)}
          </select>
        </label>
        <div className="grid g2">
          <label className="fld"><span>Site</span><input value={site} readOnly /></label>
          <label className="fld"><span>Start date</span><input name="startDate" required inputMode="numeric" placeholder="DD/MM/YYYY" defaultValue="18/01/2027" disabled={!props.canEdit} /></label>
        </div>
        <div className="grid g2">
          <label className="fld"><span>Australian state</span>
            <select name="state" value={auState} onChange={(event) => setAuState(event.target.value as AuState)} disabled={!props.canEdit}>
              {AU_STATES.map((code) => <option key={code} value={code}>{code}</option>)}
            </select>
          </label>
          <label className="fld"><span>Modern Award</span>
            <input name="awardLabel" list="modern-award-suggestions" required maxLength={160} value={awardName} onChange={(event) => setAwardName(event.target.value)} disabled={!props.canEdit} placeholder="Type any Modern Award name" autoComplete="off" />
            <datalist id="modern-award-suggestions">
              {MODERN_AWARD_SUGGESTIONS.map((item) => <option key={item} value={item} />)}
            </datalist>
          </label>
        </div>
        <div className="quote-toggle" role="radiogroup" aria-label="Rate structure">
          <button type="button" role="radio" aria-checked={rateStructure === 'casual-flat'} className={rateStructure === 'casual-flat' ? 'btn primary' : 'btn ghost'} onClick={() => setRateStructure('casual-flat')}>Casual Flat Rate</button>
          <button type="button" role="radio" aria-checked={rateStructure === 'penalty'} className={rateStructure === 'penalty' ? 'btn primary' : 'btn ghost'} onClick={() => setRateStructure('penalty')}>Penalty Rates</button>
        </div>
        <input type="hidden" name="rateStructure" value={rateStructure} />
        <label className="fld"><span>{rateStructure === 'penalty' ? 'Base hourly rate (before penalties)' : 'Hourly pay rate'}</span>
          <input name="hourlyRate" required inputMode="decimal" value={hourlyRate} onChange={(event) => setHourlyRate(event.target.value)} disabled={!props.canEdit} />
        </label>

        <div className="lab">Supervisor / Timesheet Approver 1</div>
        <div className="grid g4">
          <label className="fld"><span>Full name</span><input name="supervisor1Name" required value={supervisor1.name} onChange={(event) => setSupervisor1({ ...supervisor1, name: event.target.value })} disabled={!props.canEdit} /></label>
          <label className="fld"><span>Position</span><input name="supervisor1Position" required value={supervisor1.position} onChange={(event) => setSupervisor1({ ...supervisor1, position: event.target.value })} disabled={!props.canEdit} /></label>
          <label className="fld"><span>Mobile</span><input name="supervisor1Mobile" required value={supervisor1.mobile} onChange={(event) => setSupervisor1({ ...supervisor1, mobile: event.target.value })} disabled={!props.canEdit} /></label>
          <label className="fld"><span>Email</span><input name="supervisor1Email" type="email" required value={supervisor1.email} onChange={(event) => setSupervisor1({ ...supervisor1, email: event.target.value })} disabled={!props.canEdit} /></label>
        </div>
        <div className="lab">Supervisor / Timesheet Approver 2</div>
        <div className="grid g4">
          <label className="fld"><span>Full name</span><input name="supervisor2Name" required value={supervisor2.name} onChange={(event) => setSupervisor2({ ...supervisor2, name: event.target.value })} disabled={!props.canEdit} /></label>
          <label className="fld"><span>Position</span><input name="supervisor2Position" required value={supervisor2.position} onChange={(event) => setSupervisor2({ ...supervisor2, position: event.target.value })} disabled={!props.canEdit} /></label>
          <label className="fld"><span>Mobile</span><input name="supervisor2Mobile" required value={supervisor2.mobile} onChange={(event) => setSupervisor2({ ...supervisor2, mobile: event.target.value })} disabled={!props.canEdit} /></label>
          <label className="fld"><span>Email</span><input name="supervisor2Email" type="email" required value={supervisor2.email} onChange={(event) => setSupervisor2({ ...supervisor2, email: event.target.value })} disabled={!props.canEdit} /></label>
        </div>
        <div className="lab">Accounts details</div>
        <div className="grid g3e">
          <label className="fld"><span>Accounts contact</span><input name="accountsName" required defaultValue={props.accounts.name} disabled={!props.canEdit} /></label>
          <label className="fld"><span>Accounts email</span><input name="accountsEmail" type="email" required defaultValue={props.accounts.email} disabled={!props.canEdit} /></label>
          <label className="fld"><span>Accounts phone</span><input name="accountsPhone" required defaultValue={props.accounts.phone || '08 9321 5500'} disabled={!props.canEdit} /></label>
        </div>
        <div className="lab">PO Required</div>
        <div className="quote-toggle" role="radiogroup" aria-label="PO Required">
          <button type="button" role="radio" aria-checked={poRequired === 'yes'} className={poRequired === 'yes' ? 'btn primary' : 'btn ghost'} onClick={() => setPoRequired('yes')}>Yes</button>
          <button type="button" role="radio" aria-checked={poRequired === 'no'} className={poRequired === 'no' ? 'btn primary' : 'btn ghost'} onClick={() => setPoRequired('no')}>No</button>
        </div>
        <input type="hidden" name="poRequired" value={poRequired} />
        {poRequired === 'yes' && (
          <div className="grid g2">
            <label className="fld"><span>PO Frequency</span>
              <select name="poFrequency" required disabled={!props.canEdit} defaultValue="Weekly">
                {PO_FREQUENCIES.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label className="fld"><span>PO number (optional)</span><input name="poNumber" disabled={!props.canEdit} /></label>
          </div>
        )}
        {poRequired === 'no' && <input type="hidden" name="poFrequency" value="" />}
        <section className="locked-terms" aria-readonly="true">
          <div className="lab" style={{ color: 'var(--pay)' }}>Locked quote terms</div>
          <ul>{LOCKED_QUOTE_TERMS.map((term) => <li key={term}>{term}</li>)}</ul>
        </section>
        <label className="check"><input type="checkbox" name="agreeTerms" value="yes" checked={agree} onChange={(event) => setAgree(event.target.checked)} disabled={!props.canEdit} /> I agree to these terms and approve the all-inclusive charge rate per hour + GST</label>
        {props.canEdit && <button className="btn primary" disabled={pending || !agree || !props.accountApproved || !selected} style={{ alignSelf: 'flex-start' }}>{pending ? 'Submitting…' : 'Submit offer to Pending'}</button>}
      </form>
      <ChargeRatePanel quote={quote} sticky />
    </div>
  );
}
