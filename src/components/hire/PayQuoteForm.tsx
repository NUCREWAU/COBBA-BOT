'use client';

import { useMemo, useState } from 'react';
import { submitQuote, type PayFormState } from '@/lib/hire/pay-actions';
import {
  AU_STATES,
  LOCKED_QUOTE_TERMS,
  MODERN_AWARD_SUGGESTIONS,
  PO_FREQUENCIES,
  STATE_ON_COSTS,
  SUPER_RATE,
  awardByName,
  calculateQuote,
  hourlyRateBreakdown,
  money,
  percent,
  type AuState,
  type RateStructure,
} from '@/lib/hire/payroll-costs';
import type { SupervisorContact, SupervisorPair } from '@/lib/hire/supervisors';
import { HourlyRateBreakdown } from '@/components/hire/HourlyRateBreakdown';
import { useActionState } from 'react';

export type SiteSupervisors = { site: string; supervisor1: SupervisorContact | null; supervisor2: SupervisorContact | null };

function pairForSite(site: string, defaults: SupervisorPair, sites: SiteSupervisors[]): SupervisorPair {
  const match = sites.find((row) => row.site.trim().toLowerCase() === site.trim().toLowerCase());
  return {
    supervisor1: match?.supervisor1?.name ? match.supervisor1 : defaults.supervisor1,
    supervisor2: match?.supervisor2?.name ? match.supervisor2 : defaults.supervisor2,
  };
}

export function PayQuoteForm(props: {
  canEdit: boolean;
  setupReady: boolean;
  defaults: SupervisorPair;
  siteSupervisors: SiteSupervisors[];
  accounts: { name: string; email: string; phone: string };
}) {
  const [state, action, pending] = useActionState<PayFormState, FormData>(submitQuote, {});
  const [site, setSite] = useState('Site A');
  const [auState, setAuState] = useState<AuState>('WA');
  const [awardName, setAwardName] = useState<string>(MODERN_AWARD_SUGGESTIONS[0]);
  const [rateStructure, setRateStructure] = useState<RateStructure>('casual-flat');
  const [hourlyRate, setHourlyRate] = useState('58');
  const [ordinary, setOrdinary] = useState('38');
  const [overtime, setOvertime] = useState('0');
  const [saturday, setSaturday] = useState('0');
  const [sunday, setSunday] = useState('0');
  const [publicHoliday, setPublicHoliday] = useState('0');
  const [poRequired, setPoRequired] = useState<'yes' | 'no'>('no');
  const [agree, setAgree] = useState(false);
  const initial = pairForSite(site, props.defaults, props.siteSupervisors);
  const [supervisor1, setSupervisor1] = useState(initial.supervisor1);
  const [supervisor2, setSupervisor2] = useState(initial.supervisor2);

  const calc = useMemo(() => calculateQuote({
    state: auState,
    awardName,
    rateStructure,
    hourlyRate: Number(hourlyRate) || 0,
    hours: {
      ordinary: Number(ordinary) || 0,
      overtime: Number(overtime) || 0,
      saturday: Number(saturday) || 0,
      sunday: Number(sunday) || 0,
      publicHoliday: Number(publicHoliday) || 0,
    },
  }), [auState, awardName, rateStructure, hourlyRate, ordinary, overtime, saturday, sunday, publicHoliday]);
  const onCosts = STATE_ON_COSTS[auState];
  const award = awardByName(awardName);
  const hourly = hourlyRateBreakdown(Number(hourlyRate) || 0, auState);

  function changeSite(next: string) {
    setSite(next);
    const pair = pairForSite(next, props.defaults, props.siteSupervisors);
    setSupervisor1(pair.supervisor1);
    setSupervisor2(pair.supervisor2);
  }

  return (
    <form action={action} className="card pad quote-form">
      {state.error && <div className="banner err" role="alert">{state.error}</div>}
      {!props.setupReady && <div className="banner warn">Confirm company and billing before this quote can move to Pending.</div>}
      <div className="lab" style={{ color: 'var(--pay)' }}>Cobba Pay quote</div>
      <p className="setup-copy">Build the payroll quote here. Supervisors and accounts details pre-fill from Customer Set-up, and a site template can override the supervisors. NUCREW quote terms stay locked.</p>
      <div className="grid g2">
        <label className="fld"><span>Worker name</span><input name="workerName" required defaultValue="Riley T." disabled={!props.canEdit} /></label>
        <label className="fld"><span>Role</span><input name="role" required defaultValue="Boilermaker" disabled={!props.canEdit} /></label>
      </div>
      <div className="grid g2">
        <label className="fld"><span>Site</span><input name="site" required value={site} onChange={(event) => changeSite(event.target.value)} disabled={!props.canEdit} /></label>
        <label className="fld"><span>Start date</span><input name="startDate" required inputMode="numeric" placeholder="DD/MM/YYYY" defaultValue="08/01/2027" disabled={!props.canEdit} /></label>
      </div>
      <div className="grid g2">
        <label className="fld"><span>Australian state</span>
          <select name="state" value={auState} onChange={(event) => setAuState(event.target.value as AuState)} disabled={!props.canEdit}>
            {AU_STATES.map((code) => <option key={code} value={code}>{code} · {STATE_ON_COSTS[code].name}</option>)}
          </select>
        </label>
        <label className="fld"><span>Modern Award</span>
          <input
            name="awardLabel"
            list="modern-award-suggestions"
            required
            maxLength={160}
            value={awardName}
            onChange={(event) => setAwardName(event.target.value)}
            disabled={!props.canEdit}
            placeholder="Type any Modern Award name"
            autoComplete="off"
          />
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
      <div className="grid g2">
        <label className="fld"><span>Hourly pay rate (AUD $)</span><input name="hourlyRate" required inputMode="decimal" value={hourlyRate} onChange={(event) => setHourlyRate(event.target.value)} disabled={!props.canEdit} /></label>
        <label className="fld"><span>{rateStructure === 'casual-flat' ? 'Casual hours per week' : 'Ordinary hours'}</span><input name="ordinaryHours" required inputMode="decimal" value={ordinary} onChange={(event) => setOrdinary(event.target.value)} disabled={!props.canEdit} /></label>
      </div>
      {rateStructure === 'penalty' && (
        <div className="grid g4">
          <label className="fld"><span>Overtime hours · {award.overtime * 100}%</span><input name="overtimeHours" inputMode="decimal" value={overtime} onChange={(event) => setOvertime(event.target.value)} disabled={!props.canEdit} /></label>
          <label className="fld"><span>Saturday hours · {award.saturday * 100}%</span><input name="saturdayHours" inputMode="decimal" value={saturday} onChange={(event) => setSaturday(event.target.value)} disabled={!props.canEdit} /></label>
          <label className="fld"><span>Sunday hours · {award.sunday * 100}%</span><input name="sundayHours" inputMode="decimal" value={sunday} onChange={(event) => setSunday(event.target.value)} disabled={!props.canEdit} /></label>
          <label className="fld"><span>Public holiday hours · {award.publicHoliday * 100}%</span><input name="publicHolidayHours" inputMode="decimal" value={publicHoliday} onChange={(event) => setPublicHoliday(event.target.value)} disabled={!props.canEdit} /></label>
        </div>
      )}
      {rateStructure === 'casual-flat' && (
        <>
          <input type="hidden" name="overtimeHours" value="0" />
          <input type="hidden" name="saturdayHours" value="0" />
          <input type="hidden" name="sundayHours" value="0" />
          <input type="hidden" name="publicHolidayHours" value="0" />
        </>
      )}

      <div aria-live="polite">
        <HourlyRateBreakdown breakdown={hourly} penalty={rateStructure === 'penalty'} />
      </div>

      <section className="quote-costs" aria-live="polite">
        <div className="lab" style={{ color: 'var(--pay)' }}>{onCosts.name} statutory on-costs</div>
        <p className="setup-copy">{onCosts.payrollTaxNote}</p>
        <p className="setup-copy">{onCosts.workersCompNote}</p>
        <div className="quote-row"><span>Wages</span><b>{money(calc.wages)}</b></div>
        <div className="quote-row"><span>Superannuation {percent(SUPER_RATE)}</span><b>{money(calc.superannuation)}</b></div>
        <div className="quote-row"><span>Payroll Tax {percent(onCosts.payrollTaxRate)}</span><b>{money(calc.payrollTax)}</b></div>
        <div className="quote-row"><span>Workers’ Compensation estimate {percent(onCosts.workersCompRate)}</span><b>{money(calc.workersComp)}</b></div>
        <div className="quote-row"><span>NUCREW markup</span><b>{money(calc.markup)}</b></div>
        <div className="quote-row total"><span>Weekly quote</span><b>{money(calc.weeklyTotal)}</b></div>
        <p className="setup-copy">Payroll tax is shown at the state rate. It is payable when group wages pass the state threshold of {money(onCosts.payrollTaxThreshold)}. Workers’ Compensation is an estimate and the insurer rate can differ by industry and claims history.</p>
      </section>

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
        <label className="fld"><span>Accounts phone</span><input name="accountsPhone" required defaultValue={props.accounts.phone} disabled={!props.canEdit} /></label>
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
        <p className="setup-copy">These NUCREW terms are read-only. You can edit the supervisor and quote inputs above. You cannot alter the quote terms.</p>
        <ul>
          {LOCKED_QUOTE_TERMS.map((term) => <li key={term}>{term}</li>)}
        </ul>
      </section>
      <label className="check"><input type="checkbox" name="agreeTerms" value="yes" checked={agree} onChange={(event) => setAgree(event.target.checked)} disabled={!props.canEdit} /> I agree to these terms and approve the all-inclusive rate per hour (+ GST) for hours worked</label>
      {props.canEdit && <button className="btn primary" disabled={pending || !agree} style={{ alignSelf: 'flex-start' }}>{pending ? 'Submitting…' : 'Submit quote to Pending'}</button>}
    </form>
  );
}
