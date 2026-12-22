'use client';

import { useMemo, useState } from 'react';
import { submitQuote, type PayFormState } from '@/lib/hire/pay-actions';
import { LOCKED_QUOTE_TERMS, PO_FREQUENCIES, type RateStructure } from '@/lib/hire/payroll-costs';
import { AU_STATES, clientCharge, isPayQuoteState, type AuState, type RateCard } from '@/lib/pay/oncosts';
import { assessAward, awardByCode, awardsForRole, MODERN_AWARD_CATALOGUE, searchAwards } from '@/lib/pay/modern-awards';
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
  const [rateStructure, setRateStructure] = useState<RateStructure>('casual-flat');
  const [hourlyRate, setHourlyRate] = useState(selected?.rate.replace(/[^0-9.]/g, '') || '65');
  const [poRequired, setPoRequired] = useState<'yes' | 'no'>('no');
  const [agree, setAgree] = useState(false);
  const initialMatch = awardsForRole(first?.role || '');
  const [awardKnown, setAwardKnown] = useState<'yes' | 'no'>('no');
  const [awardQuery, setAwardQuery] = useState('');
  const [awardCode, setAwardCode] = useState(initialMatch.best.award.code);
  const [classificationId, setClassificationId] = useState(initialMatch.best.classificationId);
  const initial = pairForSite(site, props.defaults, props.siteSupervisors);
  const [supervisor1, setSupervisor1] = useState(initial.supervisor1);
  const [supervisor2, setSupervisor2] = useState(initial.supervisor2);
  const quote = useMemo(() => clientCharge({ base: Number(hourlyRate) || 0, state: auState }), [hourlyRate, auState]);
  const award = useMemo(() => assessAward({ role: selected?.role || '', payRate: Number(hourlyRate) || 0, rateStructure, code: awardCode, classificationId }), [selected?.role, hourlyRate, rateStructure, awardCode, classificationId]);
  const selectedAward = awardByCode(awardCode) ?? initialMatch.best.award;
  const roleAwards = awardsForRole(selected?.role || '');
  const searchHits = searchAwards(awardQuery);

  function applyAward(code: string, nextClassification?: string) {
    const next = awardByCode(code);
    if (!next) return;
    setAwardCode(next.code);
    const roleMatch = awardsForRole(selected?.role || '');
    const preferred = nextClassification
      ?? (roleMatch.best.award.code === next.code ? roleMatch.best.classificationId : undefined);
    const fallback = next.classifications.find((row) => row.id === preferred)?.id ?? next.classifications[0]?.id ?? '';
    setClassificationId(fallback);
  }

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
    if (awardKnown === 'no') {
      const match = awardsForRole(worker.role);
      setAwardCode(match.best.award.code);
      setClassificationId(match.best.classificationId);
    }
  }

  return (
    <div className="quote-layout">
      <form id="pay-offer-form" action={action} className="card pad quote-form">
        {state.error && <div className="banner err" role="alert">{state.error}</div>}
        {!props.accountApproved && <div className="banner warn">Customer set-up must be approved before this offer can move to Pending.</div>}
        <div className="lab" style={{ color: 'var(--pay)' }}>Enter an offer</div>
        <p className="setup-copy">Pick a worker who is Ready to start in Cobba Onboard. You send one all-inclusive charge rate per hour + GST to the COBBA team for approval.</p>
        <input type="hidden" name="workerId" value={selected?.id ?? ''} />
        <input type="hidden" name="workerName" value={selected?.name ?? ''} />
        <input type="hidden" name="role" value={selected?.role ?? ''} />
        <input type="hidden" name="site" value={site} />
        <input type="hidden" name="awardCode" value={awardCode} />
        <input type="hidden" name="awardClassificationId" value={classificationId} />
        <label className="fld"><span>Ready to start worker</span>
          <select value={workerId} onChange={(event) => pickWorker(event.target.value)} required disabled={!props.canEdit || props.workers.length === 0}>
            {props.workers.length === 0 && <option value="">No worker is Ready to start yet</option>}
            {props.workers.map((worker) => <option key={worker.id} value={worker.id}>{worker.name} · {worker.role} · {worker.site} · Ready to start</option>)}
          </select>
        </label>
        <div className="grid g2">
          <label className="fld"><span>Site</span><input value={site} readOnly /></label>
          <label className="fld"><span>Start date</span><input name="startDate" required inputMode="numeric" placeholder="DD/MM/YYYY" defaultValue="18/01/2027" disabled={!props.canEdit} /></label>
        </div>
        <div className="grid g2">
          <label className="fld"><span>Australian state</span>
            <select name="state" value={auState} onChange={(event) => { if (isPayQuoteState(event.target.value)) setAuState(event.target.value); }} disabled={!props.canEdit}>
              {AU_STATES.map((code) => {
                const open = isPayQuoteState(code);
                return <option key={code} value={code} disabled={!open}>{open ? code : `${code} — Coming soon`}</option>;
              })}
            </select>
          </label>
        </div>
        <div className="lab">Do you know what award this falls under?</div>
        <div className="quote-toggle" role="radiogroup" aria-label="Do you know what award this falls under?">
          <button type="button" role="radio" aria-checked={awardKnown === 'yes'} className={awardKnown === 'yes' ? 'btn primary' : 'btn ghost'} onClick={() => setAwardKnown('yes')}>Yes</button>
          <button type="button" role="radio" aria-checked={awardKnown === 'no'} className={awardKnown === 'no' ? 'btn primary' : 'btn ghost'} onClick={() => {
            setAwardKnown('no');
            const match = awardsForRole(selected?.role || '');
            setAwardCode(match.best.award.code);
            setClassificationId(match.best.classificationId);
            setAwardQuery('');
          }}>No</button>
        </div>
        {awardKnown === 'yes' ? (
          <div className="award-pick">
            <label className="fld"><span>Search awards</span>
              <input value={awardQuery} onChange={(event) => setAwardQuery(event.target.value)} placeholder="Mining, MA000011, Road Transport, Electrical…" disabled={!props.canEdit} />
            </label>
            <div className="award-hits" role="listbox" aria-label="Matching awards">
              {searchHits.map((row) => (
                <button key={row.code} type="button" className={row.code === awardCode ? 'award-hit on' : 'award-hit'} onClick={() => { applyAward(row.code); setAwardQuery(row.shortName); }} disabled={!props.canEdit}>
                  {row.shortName} · {row.code}
                </button>
              ))}
              {searchHits.length === 0 && <p className="setup-copy">No award matches that search.</p>}
            </div>
          </div>
        ) : (
          <label className="fld"><span>Modern Award for this role</span>
            <select value={awardCode} onChange={(event) => applyAward(event.target.value)} disabled={!props.canEdit}>
              <optgroup label="Relevant to this position">
                {roleAwards.relevant.map((row) => <option key={row.code} value={row.code}>{row.shortName} · {row.code}</option>)}
              </optgroup>
              <optgroup label="All awards">
                {MODERN_AWARD_CATALOGUE.filter((row) => !roleAwards.relevant.some((item) => item.code === row.code)).map((row) => (
                  <option key={row.code} value={row.code}>{row.shortName} · {row.code}</option>
                ))}
              </optgroup>
            </select>
          </label>
        )}
        <label className="fld"><span>Classification</span>
          <select value={classificationId} onChange={(event) => setClassificationId(event.target.value)} disabled={!props.canEdit}>
            {selectedAward.classifications.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
          </select>
        </label>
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
      </form>
      <ChargeRatePanel quote={quote} sticky rateStructure={rateStructure} award={award} showSubmit={props.canEdit} submitDisabled={pending || !agree || !props.accountApproved || !selected || award.status === 'below'} />
    </div>
  );
}
