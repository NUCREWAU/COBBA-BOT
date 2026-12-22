'use client';

import Link from 'next/link';
import { useActionState, useMemo, useState } from 'react';
import { lodgeVacancy, updateVacancy, type LodgeState } from '@/lib/hire/actions';
import { titlesForIndustry, withCurrentOption, type HireClassifications } from '@/lib/hire/classification-types';
import { JOBADDER_CATEGORIES, JOBADDER_WORK_TYPES } from '@/lib/hire/jobadder-fields';
import { SEEK_AD_PRICE, SEEK_AD_SUMMARY, TALENT_SEARCH_SUMMARY } from '@/lib/hire/seek-ads';
import { siteSuggestion, vacancyPayDefaults, vacancyWorkplace } from '@/lib/hire/vacancy-pay';

const ROTATING = /fifo|dido|rotat|\d+\s*[:/]\s*\d+|swing/i;
const WORK_TYPE_KEYS = ['permanent', 'casual'] as const;
const QUAL_KINDS = ['Degree', 'Trade', 'Certificate', 'Licence or ticket'] as const;

const ADS = [
  { v: 'brand', t: 'SEEK ad, your brand', d: '30-day Branded StandOut advertisement with your logo. Our team polishes it.', p: SEEK_AD_PRICE },
  { v: 'behalf', t: 'SEEK ad, on your behalf', d: '30-day Branded StandOut advertisement under Cobba Hire. Your name stays private.', p: SEEK_AD_PRICE },
  { v: 'none', t: 'Talent Search', d: TALENT_SEARCH_SUMMARY, p: 'No extra cost' },
] as const;

export type LodgeSite = { id: string; name: string; address?: string | null };
export type SkillChip = { label: string; need: 'must' | 'nice' };
export type QualChip = { label: string; kind: (typeof QUAL_KINDS)[number]; need: 'must' | 'nice' };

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
  hours_text?: string | null;
  must_haves?: string[] | null;
  ad_option?: 'brand' | 'behalf' | 'none' | null;
  start_date?: string | null;
  duties?: string | null;
  duration?: string | null;
  key_skills?: SkillChip[] | null;
  qualifications?: { label: string; kind: string; need: 'must' | 'nice' }[] | null;
  document_name?: string | null;
  position_title?: string | null;
  region?: string | null;
  pay_hourly?: number | null;
};

function demoDefaults(lists: HireClassifications) {
  const industry = lists.industries.find((row) => lists.titles.some((title) => title.industryId === row.id)) ?? lists.industries[0];
  return {
    industry: industry?.name ?? '',
    title: lists.titles.find((row) => row.industryId === industry?.id)?.name ?? '',
    roster: lists.rosters[0] ?? '',
    region: lists.regions[0]?.name ?? '',
  };
}

function auDate(value?: string | null) {
  if (!value) return '';
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : value;
}

export function LodgeForm({ sites, billing, demo = false, vacancy, classifications }: { sites: LodgeSite[]; billing: string | null; demo?: boolean; vacancy?: LodgeVacancy; classifications: HireClassifications }) {
  const editing = Boolean(vacancy);
  const [state, action, pending] = useActionState<LodgeState, FormData>(editing ? updateVacancy : lodgeVacancy, {});
  const payDefaults = vacancyPayDefaults(vacancy?.pay_text ?? '', vacancy?.work_type);
  const seeded = demo && !vacancy ? demoDefaults(classifications) : null;
  const [title, setTitle] = useState(vacancy?.position_title || vacancy?.title || seeded?.title || '');
  const [industry, setIndustry] = useState(vacancy?.industry ?? seeded?.industry ?? '');
  const [specialty, setSpecialty] = useState(vacancy?.specialty ?? '');
  const [workType, setWorkType] = useState<(typeof WORK_TYPE_KEYS)[number]>(vacancy?.work_type === 'casual' ? 'casual' : 'permanent');
  const [casualRate, setCasualRate] = useState<'casual-flat' | 'penalty'>(payDefaults.casualRate);
  const [roster, setRoster] = useState(vacancy?.roster ?? seeded?.roster ?? '');
  const [region, setRegion] = useState(vacancy?.region ?? seeded?.region ?? '');
  const [workplace, setWorkplace] = useState(vacancy ? vacancyWorkplace(vacancy) : demo ? siteSuggestion(sites.find((site) => site.name.startsWith('Head office')) ?? sites[0] ?? { name: '' }) : '');
  const [duties, setDuties] = useState(vacancy?.duties ?? (demo && !vacancy ? 'Process supplier invoices\nReconcile the accounts payable ledger' : ''));
  const [duration, setDuration] = useState(vacancy?.duration ?? (demo && !vacancy ? 'Ongoing' : ''));
  const [hourlyRate, setHourlyRate] = useState(payDefaults.hourlyRate || (demo && !vacancy ? '55' : ''));
  const [salaryFrom, setSalaryFrom] = useState(payDefaults.salaryFrom || (demo && !vacancy ? '75000' : ''));
  const [skills, setSkills] = useState<SkillChip[]>(vacancy?.key_skills?.length ? vacancy.key_skills : demo && !vacancy ? [{ label: 'Xero', need: 'must' }, { label: 'Accounts payable', need: 'must' }] : []);
  const [skillDraft, setSkillDraft] = useState('');
  const [quals, setQuals] = useState<QualChip[]>((vacancy?.qualifications ?? []).map((qual) => ({
    label: qual.label,
    kind: (QUAL_KINDS as readonly string[]).includes(qual.kind) ? qual.kind as QualChip['kind'] : 'Certificate',
    need: qual.need,
  })));
  const [qualDraft, setQualDraft] = useState('');
  const [qualKind, setQualKind] = useState<(typeof QUAL_KINDS)[number]>('Certificate');
  const [ad, setAd] = useState<'brand' | 'behalf' | 'none'>(vacancy?.ad_option ?? 'brand');
  const [fileName, setFileName] = useState(vacancy?.document_name ?? '');
  const remote = ROTATING.test(roster);
  const subCategories = JOBADDER_CATEGORIES.find((category) => category.label === industry)?.subCategories ?? [];
  const industryOptions = withCurrentOption(classifications.industries.map((row) => row.name), vacancy?.industry);
  const currentTitle = vacancy ? (vacancy.position_title || vacancy.title) : null;
  const keepCurrentTitle = Boolean(vacancy && ((vacancy.industry ?? '') === industry || (!vacancy.industry && !industry) || titlesForIndustry(classifications, industry).length === 0));
  const titleOptions = withCurrentOption(titlesForIndustry(classifications, industry), keepCurrentTitle ? currentTitle : null);
  const rosterOptions = withCurrentOption(classifications.rosters, vacancy?.roster);
  const regionOptions = withCurrentOption(classifications.regions.map((row) => row.name), vacancy?.region);
  const workplaceDefault = workplace;

  const meter = useMemo(() => {
    const checks = [
      { label: 'Position title', done: title.trim().length > 1 },
      { label: 'Workplace', done: workplace.trim().length > 1 },
      { label: 'Pay', done: workType === 'casual' ? Boolean(hourlyRate) : Boolean(salaryFrom) },
      { label: 'Duties', done: duties.trim().length > 1 },
      { label: 'Duration', done: duration.trim().length > 0 },
      { label: 'Key skills', done: skills.length > 0 },
      { label: 'Qualifications', done: quals.length > 0 },
      { label: 'Job description upload', done: Boolean(fileName) },
    ];
    const done = checks.filter((item) => item.done).length;
    return { checks, pct: Math.round((done / checks.length) * 100) };
  }, [title, workplace, workType, hourlyRate, salaryFrom, duties, duration, skills.length, quals.length, fileName]);

  if (state.ok) {
    return (
      <div className="card pad banner ok" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div><b style={{ color: 'var(--green)' }}>{editing ? 'Vacancy updated' : 'Vacancy lodged'}{state.jobId ? ` · Job ${state.jobId}` : ''}</b>
          <div style={{ color: '#bdbdbd', marginTop: 3 }}>{editing ? 'The workplace, pay and ad details are saved on this vacancy.' : 'Cobba has started searching. If you chose a SEEK ad, our team will check and post it. That does not hold up the search.'}</div></div>
        <Link href={vacancy ? `/portal/hire/vacancies?v=${vacancy.id}` : '/portal/hire/vacancies'} className="btn" style={{ background: 'var(--hire)', color: '#050505' }}>See live vacancies →</Link>
      </div>
    );
  }

  return (
    <div className="lodge-layout">
      <form action={action} onReset={(e) => e.preventDefault()} className="lodge-form">
        {vacancy && <input type="hidden" name="vacancyId" value={vacancy.id} />}
        <input type="hidden" name="keySkills" value={JSON.stringify(skills)} />
        <input type="hidden" name="qualifications" value={JSON.stringify(quals)} />
        <input type="hidden" name="mustHaves" value={skills.filter((skill) => skill.need === 'must').map((skill) => skill.label).join('\n') || duties || 'See duties'} />
        {state.error && <div className="banner err" role="alert">{state.error}</div>}

        <section className="card pad form-card">
          <div className="lab" style={{ color: 'var(--hire)' }}>01 · The role</div>
          <div className="grid g3">
            <label className="fld"><span>Position title</span>
              <select name="title" required value={title} onChange={(e) => setTitle(e.target.value)}>
                <option value="" disabled>Choose</option>
                {titleOptions.map((name) => <option key={name} value={name}>{name}</option>)}
              </select></label>
            <label className="fld"><span>Positions</span><input name="positions" type="number" min={1} max={200} defaultValue={vacancy?.positions ?? 1} required /></label>
            <label className="fld"><span>Work type</span>
              <select name="workType" required value={workType} onChange={(e) => setWorkType(e.target.value as (typeof WORK_TYPE_KEYS)[number])}>
                {WORK_TYPE_KEYS.map((key) => <option key={key} value={key}>{JOBADDER_WORK_TYPES[key].label}</option>)}
              </select></label>
          </div>
          <div className="grid g2">
            <label className="fld"><span>Industry</span>
              <select name="industry" required value={industry} onChange={(e) => {
                const next = e.target.value;
                setIndustry(next);
                setSpecialty('');
                const nextTitles = titlesForIndustry(classifications, next);
                if (!nextTitles.includes(title) && !(vacancy && title === (vacancy.position_title || vacancy.title) && nextTitles.length === 0)) setTitle('');
              }}>
                <option value="" disabled>Choose</option>
                {industryOptions.map((name) => <option key={name} value={name}>{name}</option>)}
              </select></label>
            <label className="fld"><span>Specialty</span>
              <select name="specialty" value={specialty} onChange={(e) => setSpecialty(e.target.value)} disabled={!industry}>
                <option value="">{subCategories.length ? 'Choose' : 'No sub-category'}</option>
                {subCategories.map((s) => <option key={s.id} value={s.label}>{s.label}</option>)}
              </select></label>
          </div>
          <label className="fld"><span>Workplace / Site Location</span>
            <input name="workplace" list="saved-workplaces" required maxLength={160} placeholder="e.g. Site A, Kalgoorlie WA" value={workplaceDefault} onChange={(e) => setWorkplace(e.target.value)} />
            <datalist id="saved-workplaces">
              {sites.map((site) => <option key={site.id} value={siteSuggestion(site)} />)}
            </datalist>
            <small>The workplace is the location. Choose a saved site, or type the workplace.</small>
          </label>
          <label className="fld"><span>Region</span>
            <select name="region" required={!editing || Boolean(vacancy?.region)} value={region} onChange={(e) => setRegion(e.target.value)}>
              <option value="" disabled={Boolean(!editing || vacancy?.region)}>Choose</option>
              {regionOptions.map((name) => <option key={name} value={name}>{name}</option>)}
            </select></label>
          <div className="grid g2">
            <label className="fld"><span>Start date</span><input name="startDate" inputMode="numeric" placeholder="DD/MM/YYYY" defaultValue={vacancy ? auDate(vacancy.start_date) : demo ? '11/01/2027' : undefined} /></label>
            <label className="fld"><span>Duration</span><input name="duration" maxLength={80} placeholder="e.g. Ongoing, or 6 months" value={duration} onChange={(e) => setDuration(e.target.value)} /></label>
          </div>
        </section>

        <section className="card pad form-card">
          <div className="lab" style={{ color: 'var(--hire)' }}>02 · Pay and hours</div>
          {workType === 'casual' ? (
            <>
              <div className="quote-toggle" role="radiogroup" aria-label="Casual rate">
                <button type="button" role="radio" aria-checked={casualRate === 'casual-flat'} className={casualRate === 'casual-flat' ? 'btn primary' : 'btn ghost'} onClick={() => setCasualRate('casual-flat')}>Casual Flat Rate</button>
                <button type="button" role="radio" aria-checked={casualRate === 'penalty'} className={casualRate === 'penalty' ? 'btn primary' : 'btn ghost'} onClick={() => setCasualRate('penalty')}>Penalty Rates</button>
              </div>
              <input type="hidden" name="casualRate" value={casualRate} />
              <label className="fld"><span>{casualRate === 'penalty' ? 'Base hourly rate (before penalties)' : 'Hourly rate'}</span>
                <input name="hourlyRate" required inputMode="decimal" placeholder="$ / hr" value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} />
                {casualRate === 'penalty' && <small>Cobba applies the award’s overtime, weekend, and night rates on top of this base rate.</small>}
              </label>
            </>
          ) : (
            <div className="grid g2">
              <label className="fld"><span>Annual salary</span>
                <input name="salaryFrom" required inputMode="decimal" placeholder="$ / year + Super" value={salaryFrom} onChange={(e) => setSalaryFrom(e.target.value)} />
              </label>
              <label className="fld"><span>Salary range to (optional)</span>
                <input name="salaryTo" inputMode="decimal" placeholder="$ / year + Super" defaultValue={payDefaults.salaryTo || (demo && !vacancy ? '85000' : undefined)} />
              </label>
            </div>
          )}
          <div className="grid g2">
            <label className="fld"><span>Hours</span><input name="hoursText" placeholder="e.g. 12 hrs paid per day" defaultValue={vacancy?.hours_text ?? (demo && !vacancy ? 'Mon to Fri, 38 hrs' : undefined)} /></label>
            <label className="fld"><span>Roster</span>
              <select name="roster" required={!editing || Boolean(vacancy?.roster)} value={roster} onChange={(e) => setRoster(e.target.value)}>
                <option value="" disabled={Boolean(!editing || vacancy?.roster)}>Choose</option>
                {rosterOptions.map((name) => <option key={name} value={name}>{name}</option>)}
              </select></label>
          </div>
          {remote && (
            <div className="grid g4">
              <label className="fld"><span>Travel hours paid</span><input name="remoteTravel" placeholder="e.g. Yes, 4 hrs" /></label>
              <label className="fld"><span>Fly days</span><input name="remoteFlyDays" placeholder="e.g. Tuesday" /></label>
              <label className="fld"><span>Point of hire / airport</span><input name="remoteAirport" placeholder="e.g. Perth" /></label>
              <label className="fld"><span>Accommodation</span><input name="remoteAccommodation" placeholder="e.g. Camp, own room" /></label>
            </div>
          )}
        </section>

        <section className="card pad form-card">
          <div className="lab" style={{ color: 'var(--hire)' }}>03 · The role in detail</div>
          <label className="fld"><span>Duties (one per line)</span><textarea name="duties" required placeholder={'Supervise the crew\nRun the daily pre-start'} value={duties} onChange={(e) => setDuties(e.target.value)} /></label>
          <div className="fld">
            <span>Key skills and experience</span>
            <div className="chip-row">
              {skills.map((skill) => (
                <button key={skill.label} type="button" className={skill.need === 'must' ? 'chip-toggle must' : 'chip-toggle'} onClick={() => setSkills(skills.map((row) => row.label === skill.label ? { ...row, need: row.need === 'must' ? 'nice' : 'must' } : row))}>
                  {skill.label} · {skill.need === 'must' ? 'Must have' : 'Nice to have'}
                </button>
              ))}
            </div>
            <div className="chip-add">
              <input value={skillDraft} onChange={(e) => setSkillDraft(e.target.value)} placeholder="Add a skill" />
              <button type="button" className="btn ghost" onClick={() => { const label = skillDraft.trim(); if (!label) return; setSkills([...skills, { label, need: 'must' }]); setSkillDraft(''); }}>Add</button>
            </div>
          </div>
          <div className="fld">
            <span>Qualifications and education</span>
            <div className="chip-row">
              {quals.map((qual) => (
                <button key={`${qual.kind}-${qual.label}`} type="button" className={qual.need === 'must' ? 'chip-toggle must' : 'chip-toggle'} onClick={() => setQuals(quals.map((row) => row.label === qual.label && row.kind === qual.kind ? { ...row, need: row.need === 'must' ? 'nice' : 'must' } : row))}>
                  {qual.kind} · {qual.label} · {qual.need === 'must' ? 'Must have' : 'Nice to have'}
                </button>
              ))}
            </div>
            <div className="chip-add">
              <select value={qualKind} onChange={(e) => setQualKind(e.target.value as (typeof QUAL_KINDS)[number])} aria-label="Qualification type">
                {QUAL_KINDS.map((kind) => <option key={kind}>{kind}</option>)}
              </select>
              <input value={qualDraft} onChange={(e) => setQualDraft(e.target.value)} placeholder="Add a qualification" />
              <button type="button" className="btn ghost" onClick={() => { const label = qualDraft.trim(); if (!label) return; setQuals([...quals, { label, kind: qualKind, need: 'must' }]); setQualDraft(''); }}>Add</button>
            </div>
          </div>
        </section>

        <section className="card pad form-card">
          <div className="lab" style={{ color: 'var(--hire)' }}>04 · Upload</div>
          <p className="setup-copy">Optional job description or scope of works. PDF or Word, up to 10 MB.</p>
          <label
            className="drop-zone"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const file = event.dataTransfer.files[0];
              const input = document.getElementById('vacancy-doc') as HTMLInputElement | null;
              if (!file || !input) return;
              const transfer = new DataTransfer();
              transfer.items.add(file);
              input.files = transfer.files;
              setFileName(file.name);
            }}
          >
            <span>Drag and drop a PDF or Word file, or browse</span>
            <input
              id="vacancy-doc"
              className="sr-file"
              name="vacancyDoc"
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(event) => setFileName(event.target.files?.[0]?.name ?? '')}
            />
          </label>
          {fileName && (
            <div className="file-chip">
              <span>{fileName}</span>
              <button type="button" className="btn ghost" onClick={() => {
                const input = document.getElementById('vacancy-doc') as HTMLInputElement | null;
                if (input) input.value = '';
                setFileName('');
              }}>Remove</button>
            </div>
          )}
        </section>

        <section className="card pad form-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}><div className="lab" style={{ color: 'var(--hire)' }}>05 · Advertising</div><span style={{ fontSize: 12, color: 'var(--dim)' }}>Charged only when the ad goes live</span></div>
          <p className="setup-copy">{SEEK_AD_SUMMARY} SEEK’s exact price is confirmed before charging.</p>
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
            <label className="check"><input type="checkbox" name="chargeOnFile" required />
              {billing ? `Charge the SEEK ad to the card on file (${billing}). SEEK’s exact price is confirmed before charging.` : 'Add a card in Customer set-up before the ad can be charged. SEEK’s exact price is confirmed before charging.'}</label>
          )}
        </section>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="submit" className="btn" disabled={pending} style={{ background: 'var(--hire)', color: '#050505' }}>{pending ? (editing ? 'Saving…' : 'Lodging…') : editing ? 'Save vacancy →' : 'Lodge vacancy →'}</button>
        </div>
      </form>
      <aside className="card pad role-meter">
        <div className="lab" style={{ color: 'var(--hire)' }}>How well Cobba knows this role</div>
        <b className="role-meter-pct">{meter.pct}%</b>
        <div className="progress"><div style={{ width: `${meter.pct}%` }} /></div>
        <ul>
          {meter.checks.map((item) => <li key={item.label} className={item.done ? 'done' : ''}>{item.done ? 'Done' : 'Worth adding'} · {item.label}</li>)}
        </ul>
        <p className="setup-copy">The more detail, the better the match.</p>
      </aside>
    </div>
  );
}
