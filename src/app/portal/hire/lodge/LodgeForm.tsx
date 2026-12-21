'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { lodgeVacancy, type LodgeState } from '@/lib/hire/actions';
import {
  JOBADDER_CATEGORIES,
  JOBADDER_DEFAULT_LOCATION_ID,
  JOBADDER_LOCATIONS,
  JOBADDER_SALARY_TYPES,
  JOBADDER_WORK_TYPES,
  findCategory,
  type JobAdderSalaryType,
  type JobAdderWorkTypeKey,
} from '@/lib/hire/jobadder-fields';

const ROTATING = /fifo|dido|rotat|\d+\s*[:/]\s*\d+|swing/i;

const ADS = [
  { v: 'brand', t: 'SEEK ad, your brand', d: 'With your logo. Our team polishes it.', p: '[SEEK price] + GST' },
  { v: 'behalf', t: 'SEEK ad, on your behalf', d: 'Under Cobba Hire. Your name stays private.', p: '[SEEK price] + GST' },
  { v: 'none', t: 'No ad, talent search only', d: 'Our talent network and your database.', p: 'No extra cost' },
] as const;

const WORK_TYPE_KEYS = Object.keys(JOBADDER_WORK_TYPES) as JobAdderWorkTypeKey[];
const SALARY_TYPE_KEYS = Object.keys(JOBADDER_SALARY_TYPES) as JobAdderSalaryType[];

export function LodgeForm({ sites, billing, demo = false }: { sites: { id: string; name: string }[]; billing: string | null; demo?: boolean }) {
  const [state, action, pending] = useActionState<LodgeState, FormData>(lodgeVacancy, {});
  const [industry, setIndustry] = useState(demo ? 'Accounting' : '');
  const [specialty, setSpecialty] = useState(demo ? 'Accounts Payable' : '');
  const [workType, setWorkType] = useState<JobAdderWorkTypeKey>('permanent');
  const [salaryType, setSalaryType] = useState<JobAdderSalaryType>(JOBADDER_WORK_TYPES.permanent.defaultSalaryType);
  const [roster, setRoster] = useState(demo ? 'Standard (no remote work)' : '');
  const [ad, setAd] = useState<'brand' | 'behalf' | 'none'>('brand');
  const remote = ROTATING.test(roster);
  const subCategories = findCategory(industry)?.subCategories ?? [];

  if (state.ok) {
    return (
      <div className="card pad banner ok" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div><b style={{ color: 'var(--green)' }}>Vacancy lodged{state.jobId ? ` · JobAdder job ${state.jobId}` : ''}</b>
          <div style={{ color: '#bdbdbd', marginTop: 3 }}>Our team is checking the ad now. You&apos;ll get an alert when Cobba starts searching.</div></div>
        <Link href="/portal/hire/vacancies" className="btn" style={{ background: 'var(--hire)', color: '#050505' }}>See live vacancies →</Link>
      </div>
    );
  }

  return (
    <form action={action} onReset={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {state.error && <div className="banner err" role="alert">{state.error}</div>}

      <section className="card pad form-card">
        <div className="lab" style={{ color: 'var(--hire)' }}>01 · The role</div>
        <div className="grid g3">
          <label className="fld"><span>Position title</span><input name="title" required maxLength={100} placeholder="e.g. Site Supervisor" defaultValue={demo ? 'Accounts Officer' : undefined} /></label>
          <label className="fld"><span>Positions</span><input name="positions" type="number" min={1} max={200} defaultValue={1} required /></label>
          <label className="fld"><span>Work type</span>
            <select name="workType" required value={workType} onChange={(e) => {
              const next = e.target.value as JobAdderWorkTypeKey;
              setWorkType(next);
              setSalaryType(JOBADDER_WORK_TYPES[next].defaultSalaryType);
            }}>
              {WORK_TYPE_KEYS.map((key) => <option key={key} value={key}>{JOBADDER_WORK_TYPES[key].label}</option>)}
            </select></label>
        </div>
        <div className="grid g2">
          <label className="fld"><span>Industry</span>
            <select name="industry" required value={industry} onChange={(e) => { setIndustry(e.target.value); setSpecialty(''); }}>
              <option value="" disabled>Choose</option>
              {JOBADDER_CATEGORIES.map((c) => <option key={c.id} value={c.label}>{c.label}</option>)}
            </select></label>
          <label className="fld"><span>Specialty</span>
            <select name="specialty" value={specialty} onChange={(e) => setSpecialty(e.target.value)} disabled={!industry}>
              <option value="">{subCategories.length ? 'Choose' : 'No sub-category'}</option>
              {subCategories.map((s) => <option key={s.id} value={s.label}>{s.label}</option>)}
            </select></label>
        </div>
        <div className="grid g2">
          <label className="fld"><span>Workplace</span>
            <select name="siteId" required defaultValue={demo ? (sites.find((s) => s.name.startsWith('Head office'))?.id ?? '') : ''}>
              <option value="" disabled>Choose a saved site</option>{sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select></label>
          <label className="fld"><span>Location</span>
            <select name="locationId" required defaultValue={demo ? String(JOBADDER_DEFAULT_LOCATION_ID) : ''}>
              <option value="" disabled>Choose</option>
              {JOBADDER_LOCATIONS.map((group) => (
                <optgroup key={group.group} label={group.group}>
                  {group.locations.map((loc) => <option key={loc.id} value={loc.id}>{loc.label}</option>)}
                </optgroup>
              ))}
            </select></label>
        </div>
        <div className="grid g2">
          <label className="fld"><span>Start date</span><input name="startDate" inputMode="numeric" placeholder="DD/MM/YYYY" defaultValue={demo ? '11/01/2027' : undefined} /></label>
        </div>
      </section>

      <section className="card pad form-card">
        <div className="lab" style={{ color: 'var(--hire)' }}>02 · Pay, hours and must-haves</div>
        <div className="grid g2">
          <label className="fld"><span>Pay rate or salary</span><input name="payText" required placeholder="e.g. $75 to $100/hr + super" defaultValue={demo ? '$75,000 to $85,000 + super' : undefined} /></label>
          <label className="fld"><span>Pay type</span>
            <select name="salaryType" required value={salaryType} onChange={(e) => setSalaryType(e.target.value as JobAdderSalaryType)}>
              {SALARY_TYPE_KEYS.map((key) => <option key={key} value={key}>{JOBADDER_SALARY_TYPES[key]}</option>)}
            </select></label>
        </div>
        <div className="grid g2">
          <label className="fld"><span>Hours</span><input name="hoursText" placeholder="e.g. 12 hrs paid per day" defaultValue={demo ? 'Mon to Fri, 38 hrs' : undefined} /></label>
          <label className="fld"><span>Roster</span><input name="roster" value={roster} onChange={(e) => setRoster(e.target.value)} placeholder="e.g. Mon to Fri, or 2:1 FIFO" /></label>
        </div>
        {remote && (
          <div className="grid g4">
            <label className="fld"><span>Travel hours paid</span><input name="remoteTravel" placeholder="e.g. Yes, 4 hrs" /></label>
            <label className="fld"><span>Fly days</span><input name="remoteFlyDays" placeholder="e.g. Tuesday" /></label>
            <label className="fld"><span>Point of hire / airport</span><input name="remoteAirport" placeholder="e.g. Perth" /></label>
            <label className="fld"><span>Accommodation</span><input name="remoteAccommodation" placeholder="e.g. Camp, own room" /></label>
          </div>
        )}
        <label className="fld"><span>Must-haves (Cobba screens for these)</span><textarea name="mustHaves" required placeholder={'3+ yrs experience\nWhite card\nRight to work in Australia'} defaultValue={demo ? '3+ yrs accounts payable · Xero · Right to work in Australia' : undefined} /></label>
      </section>

      <section className="card pad form-card">
        <div style={{ display: 'flex', justifyContent: 'space-between' }}><div className="lab" style={{ color: 'var(--hire)' }}>03 · Advertising</div><span style={{ fontSize: 12, color: 'var(--dim)' }}>Charged only when the ad goes live</span></div>
        <input type="hidden" name="adOption" value={ad} />
        <div className="grid g3e" role="radiogroup" aria-label="Advertising">
          {ADS.map((a) => (
            <button key={a.v} type="button" role="radio" aria-checked={ad === a.v} className="opt" onClick={() => setAd(a.v)}>
              <span className="radio" aria-hidden="true" />
              <b>{a.t}</b><span>{a.d}</span><em>{a.p}</em>
            </button>
          ))}
        </div>
        {ad !== 'none' && (
          <label className="check"><input type="checkbox" name="chargeOnFile" defaultChecked={!!billing} disabled={!billing} />
            {billing ? `Charge the ad + GST to ${billing} on file. Tax invoice emailed.` : 'Add a card or bank account in Customer set-up to run an ad.'}</label>
        )}
      </section>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button type="button" className="btn ghost">Save draft</button>
        <button type="submit" className="btn" disabled={pending} style={{ background: 'var(--hire)', color: '#050505' }}>{pending ? 'Lodging…' : 'Lodge vacancy →'}</button>
      </div>
    </form>
  );
}
