'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { lodgeVacancy, updateVacancy, type LodgeState } from '@/lib/hire/actions';
import {
  JOBADDER_CATEGORIES,
  JOBADDER_DEFAULT_LOCATION_ID,
  JOBADDER_LOCATIONS,
  JOBADDER_WORK_TYPES,
  findCategory,
  type JobAdderWorkTypeKey,
} from '@/lib/hire/jobadder-fields';
import { SEEK_AD_PRICE, SEEK_AD_SUMMARY } from '@/lib/hire/seek-ads';
import { siteSuggestion, vacancyPayDefaults, vacancyWorkplace } from '@/lib/hire/vacancy-pay';

const ROTATING = /fifo|dido|rotat|\d+\s*[:/]\s*\d+|swing/i;

const ADS = [
  { v: 'brand', t: 'SEEK ad, your brand', d: '30-day Branded StandOut advertisement with your logo. Our team polishes it.', p: SEEK_AD_PRICE },
  { v: 'behalf', t: 'SEEK ad, on your behalf', d: '30-day Branded StandOut advertisement under Cobba Hire. Your name stays private.', p: SEEK_AD_PRICE },
  { v: 'none', t: 'Talent Search', d: '100k+ Database & Networks', p: 'No extra cost' },
] as const;

const WORK_TYPE_KEYS = ['permanent', 'casual'] as const satisfies readonly JobAdderWorkTypeKey[];

export type LodgeSite = { id: string; name: string; address?: string | null };

export type LodgeVacancy = {
  id: string;
  title: string;
  positions: number;
  work_type?: string | null;
  pay_text: string;
  roster: string | null;
  workplace_text?: string | null;
  sites: { name: string; address?: string | null } | null;
  industry?: string | null;
  specialty?: string | null;
  location_id?: number | null;
  hours_text?: string | null;
  must_haves?: string[] | null;
  ad_option?: 'brand' | 'behalf' | 'none' | null;
  start_date?: string | null;
};

function auDate(value?: string | null) {
  if (!value) return '';
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : value;
}

export function LodgeForm({ sites, billing, demo = false, vacancy }: { sites: LodgeSite[]; billing: string | null; demo?: boolean; vacancy?: LodgeVacancy }) {
  const editing = Boolean(vacancy);
  const [state, action, pending] = useActionState<LodgeState, FormData>(editing ? updateVacancy : lodgeVacancy, {});
  const payDefaults = vacancyPayDefaults(vacancy?.pay_text ?? '', vacancy?.work_type);
  const [industry, setIndustry] = useState(vacancy?.industry ?? (demo && !vacancy ? 'Accounting' : ''));
  const [specialty, setSpecialty] = useState(vacancy?.specialty ?? (demo && !vacancy ? 'Accounts Payable' : ''));
  const [workType, setWorkType] = useState<JobAdderWorkTypeKey>(vacancy?.work_type === 'casual' ? 'casual' : 'permanent');
  const [casualRate, setCasualRate] = useState<'casual-flat' | 'penalty'>(payDefaults.casualRate);
  const [roster, setRoster] = useState(vacancy?.roster ?? (demo && !vacancy ? 'Standard (no remote work)' : ''));
  const [ad, setAd] = useState<'brand' | 'behalf' | 'none'>(vacancy?.ad_option ?? 'brand');
  const remote = ROTATING.test(roster);
  const subCategories = findCategory(industry)?.subCategories ?? [];
  const workplaceDefault = vacancy ? vacancyWorkplace(vacancy) : demo ? siteSuggestion(sites.find((site) => site.name.startsWith('Head office')) ?? sites[0] ?? { name: '' }) : '';

  if (state.ok) {
    return (
      <div className="card pad banner ok" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div><b style={{ color: 'var(--green)' }}>{editing ? 'Vacancy updated' : 'Vacancy lodged'}{state.jobId ? ` · Job ${state.jobId}` : ''}</b>
          <div style={{ color: '#bdbdbd', marginTop: 3 }}>{editing ? 'The workplace, pay and ad details are saved on this vacancy.' : 'Our team is checking the ad now. You\'ll get an alert when Cobba starts searching.'}</div></div>
        <Link href={vacancy ? `/portal/hire/vacancies?v=${vacancy.id}` : '/portal/hire/vacancies'} className="btn" style={{ background: 'var(--hire)', color: '#050505' }}>See live vacancies →</Link>
      </div>
    );
  }

  return (
    <form action={action} onReset={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {vacancy && <input type="hidden" name="vacancyId" value={vacancy.id} />}
      {state.error && <div className="banner err" role="alert">{state.error}</div>}

      <section className="card pad form-card">
        <div className="lab" style={{ color: 'var(--hire)' }}>01 · The role</div>
        <div className="grid g3">
          <label className="fld"><span>Position title</span><input name="title" required maxLength={100} placeholder="e.g. Site Supervisor" defaultValue={vacancy?.title ?? (demo ? 'Accounts Officer' : undefined)} /></label>
          <label className="fld"><span>Positions</span><input name="positions" type="number" min={1} max={200} defaultValue={vacancy?.positions ?? 1} required /></label>
          <label className="fld"><span>Work type</span>
            <select name="workType" required value={workType} onChange={(e) => setWorkType(e.target.value as JobAdderWorkTypeKey)}>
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
          <label className="fld"><span>Workplace / Site Location</span>
            <input name="workplace" list="saved-workplaces" required maxLength={160} placeholder="e.g. Pilbara WA — Newman, Kalgoorlie WA, Perth Metro" defaultValue={workplaceDefault} />
            <datalist id="saved-workplaces">
              {sites.map((site) => <option key={site.id} value={siteSuggestion(site)} />)}
            </datalist>
            <small>Choose a saved site from Customer Set-up, or type the workplace.</small>
          </label>
          <label className="fld"><span>Location</span>
            <select name="locationId" required defaultValue={vacancy?.location_id ? String(vacancy.location_id) : demo ? String(JOBADDER_DEFAULT_LOCATION_ID) : ''}>
              <option value="" disabled>Choose</option>
              {JOBADDER_LOCATIONS.map((group) => (
                <optgroup key={group.group} label={group.group}>
                  {group.locations.map((loc) => <option key={loc.id} value={loc.id}>{loc.label}</option>)}
                </optgroup>
              ))}
            </select></label>
        </div>
        <div className="grid g2">
          <label className="fld"><span>Start date</span><input name="startDate" inputMode="numeric" placeholder="DD/MM/YYYY" defaultValue={vacancy ? auDate(vacancy.start_date) : demo ? '11/01/2027' : undefined} /></label>
        </div>
      </section>

      <section className="card pad form-card">
        <div className="lab" style={{ color: 'var(--hire)' }}>02 · Pay, hours and must-haves</div>
        {workType === 'casual' ? (
          <>
            <div className="quote-toggle" role="radiogroup" aria-label="Casual rate">
              <button type="button" role="radio" aria-checked={casualRate === 'casual-flat'} className={casualRate === 'casual-flat' ? 'btn primary' : 'btn ghost'} onClick={() => setCasualRate('casual-flat')}>Casual Flat Rate</button>
              <button type="button" role="radio" aria-checked={casualRate === 'penalty'} className={casualRate === 'penalty' ? 'btn primary' : 'btn ghost'} onClick={() => setCasualRate('penalty')}>Penalty Rates</button>
            </div>
            <input type="hidden" name="casualRate" value={casualRate} />
            <label className="fld"><span>Hourly rate</span>
              <input name="hourlyRate" required inputMode="decimal" placeholder="AUD $ / hr" defaultValue={payDefaults.hourlyRate || (demo && !vacancy ? '55' : undefined)} />
              <small>AUD $ / hr</small>
            </label>
          </>
        ) : (
          <div className="grid g2">
            <label className="fld"><span>Full-Time Salary</span>
              <input name="salaryFrom" required inputMode="decimal" placeholder="AUD $ / year + Super" defaultValue={payDefaults.salaryFrom || (demo && !vacancy ? '75000' : undefined)} />
              <small>AUD $ / year + Super</small>
            </label>
            <label className="fld"><span>Salary range to (optional)</span>
              <input name="salaryTo" inputMode="decimal" placeholder="AUD $ / year + Super" defaultValue={payDefaults.salaryTo || (demo && !vacancy ? '85000' : undefined)} />
              <small>Leave blank for a single figure</small>
            </label>
          </div>
        )}
        <div className="grid g2">
          <label className="fld"><span>Hours</span><input name="hoursText" placeholder="e.g. 12 hrs paid per day" defaultValue={vacancy?.hours_text ?? (demo && !vacancy ? 'Mon to Fri, 38 hrs' : undefined)} /></label>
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
        <label className="fld"><span>Must-haves (Cobba screens for these)</span><textarea name="mustHaves" required placeholder={'3+ yrs experience\nWhite card\nRight to work in Australia'} defaultValue={vacancy?.must_haves?.join('\n') ?? (demo && !vacancy ? '3+ yrs accounts payable · Xero · Right to work in Australia' : undefined)} /></label>
      </section>

      <section className="card pad form-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}><div className="lab" style={{ color: 'var(--hire)' }}>03 · Advertising</div><span style={{ fontSize: 12, color: 'var(--dim)' }}>Charged only when the ad goes live</span></div>
        <p className="setup-copy">{SEEK_AD_SUMMARY}</p>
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
            {billing ? `Charge the SEEK ad at exact cost + GST to ${billing} on file. Tax invoice emailed.` : 'Add a card or bank account in Customer set-up to run an ad.'}</label>
        )}
      </section>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        {!editing && <button type="button" className="btn ghost">Save draft</button>}
        <button type="submit" className="btn" disabled={pending} style={{ background: 'var(--hire)', color: '#050505' }}>{pending ? (editing ? 'Saving…' : 'Lodging…') : editing ? 'Save vacancy →' : 'Lodge vacancy →'}</button>
      </div>
    </form>
  );
}
