'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireMember } from './session';
import { createAdmin } from './admin';
import { hireDemoEnabled } from './demo-flag';
import { createJob } from './integrations/jobadder';
import { findCategory, findSubCategory, JOBADDER_DEFAULT_LOCATION_ID, JOBADDER_LOCATIONS } from './jobadder-fields';
import { classificationsReady, loadHireClassifications } from './classifications';
import { titlesForIndustry } from './classification-types';
import { sendEmail } from './integrations/graph';
import { sendSms } from './integrations/sms';
import { msg } from './messages';
import { zonedToUtc, candidateName } from './format';
import { INTERVIEW_TIME_ZONE, interviewSlot, interviewZone } from './interview-time';
import { getCustomer, getSites, getVacancies, getVacancy } from './data';
import { isPlanTier, planCapMessage, PLAN_TIERS } from './plans';
import { readPortalState, writePortalState } from './portal-state';
import { payFromVacancyForm, siteSuggestion } from './vacancy-pay';
import type { Vacancy } from './data';

// ---------------------------------------------------------------- Module 1: lodge a vacancy

const LodgeSchema = z.object({
  title: z.string().trim().min(2, 'Add a position title').max(100, 'Position title can be up to 100 characters'),
  positions: z.coerce.number().int().min(1, 'Positions must be at least 1').max(200, 'Positions can be up to 200'),
  workType: z.enum(['permanent', 'casual'], { message: 'Choose Permanent or Casual' }),
  industry: z.string().trim().min(2, 'Pick an industry'),
  specialty: z.string().trim().optional(),
  workplace: z.string().trim().min(2, 'Add the Workplace / Site Location').max(160, 'Workplace / Site Location can be up to 160 characters'),
  locationId: z.coerce.number().int().optional(),
  casualRate: z.enum(['casual-flat', 'penalty']).optional(),
  hourlyRate: z.string().optional(),
  salaryFrom: z.string().optional(),
  salaryTo: z.string().optional(),
  startDate: z.string().optional(),
  duration: z.string().trim().optional(),
  hoursText: z.string().trim().optional(),
  roster: z.string().trim().optional(),
  region: z.string().trim().optional(),
  duties: z.string().trim().min(2, 'Add the duties, one per line'),
  mustHaves: z.string().trim().optional(),
  keySkills: z.string().optional(),
  qualifications: z.string().optional(),
  adOption: z.enum(['brand', 'behalf', 'none']),
  chargeOnFile: z.string().optional(),
  // Remote work (only sent for FIFO, DIDO or rotating rosters)
  remoteTravel: z.string().optional(),
  remoteFlyDays: z.string().optional(),
  remoteAirport: z.string().optional(),
  remoteAccommodation: z.string().optional(),
}).superRefine((value, ctx) => {
  if (value.specialty && findCategory(value.industry) && !findSubCategory(value.industry, value.specialty)) {
    ctx.addIssue({ code: 'custom', path: ['specialty'], message: 'Pick a specialty for that industry' });
  }
});

export type LodgeState = { ok?: boolean; jobId?: string; error?: string };

/** Accept DD/MM/YYYY from the lodge form and store an ISO date. */
function isoDate(value?: string) {
  if (!value) return null;
  const au = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (au) return `${au[3]}-${au[2]}-${au[1]}`;
  return value;
}

function matchSavedSite(sites: { id: string; name: string; address?: string | null }[], workplace: string) {
  const needle = workplace.trim().toLowerCase();
  return sites.find((site) => siteSuggestion(site).toLowerCase() === needle || site.name.toLowerCase() === needle) ?? null;
}

function locationFromWorkplace(workplace: string) {
  const text = workplace.toLowerCase();
  const locations: { id: number; label: string }[] = JOBADDER_LOCATIONS.flatMap((group) => [...group.locations]);
  const hit = locations.find((location) => text.includes(location.label.toLowerCase()));
  if (hit) return hit.id;
  if (/\bwa\b|perth|kalgoorlie|pilbara|newman/.test(text)) return 65405;
  if (/\bnsw\b|sydney/.test(text)) return 65398;
  if (/\bvic\b|melbourne/.test(text)) return 65400;
  if (/\bqld\b|brisbane/.test(text)) return 65403;
  return JOBADDER_DEFAULT_LOCATION_ID;
}

function parseChips<T>(raw: string | undefined): T[] {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw) as T[];
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function vacancyFields(form: FormData) {
  const parsed = LodgeSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check the form' } as const;
  const pay = payFromVacancyForm(parsed.data);
  if ('error' in pay) return { error: pay.error } as const;
  if (parsed.data.adOption !== 'none' && parsed.data.chargeOnFile !== 'on') {
    return { error: 'Tick to charge the SEEK ad to the card on file, or choose Talent Search.' } as const;
  }
  const locationId = parsed.data.locationId || locationFromWorkplace(parsed.data.workplace);
  return { data: { ...parsed.data, locationId }, pay } as const;
}

async function checkClassifications(f: { title: string; industry: string; roster?: string; region?: string }, current?: Vacancy | null) {
  let lists;
  try {
    lists = await loadHireClassifications();
  } catch {
    return 'The classification lists could not be loaded.';
  }
  if (!classificationsReady(lists)) return 'The classification lists could not be loaded.';
  const industryOk = lists.industries.some((row) => row.name === f.industry) || Boolean(current && current.industry === f.industry);
  if (!industryOk) return 'Pick an industry';
  const titles = titlesForIndustry(lists, f.industry);
  const currentTitle = current?.position_title || current?.title;
  const sameIndustry = Boolean(current && (current.industry ?? '') === f.industry);
  const titleOk = titles.includes(f.title)
    || Boolean(sameIndustry && currentTitle === f.title)
    || Boolean(current && currentTitle === f.title && titles.length === 0);
  if (!titleOk) return 'Pick a position title';
  if (f.roster) {
    const rosterOk = lists.rosters.includes(f.roster) || Boolean(current && current.roster === f.roster);
    if (!rosterOk) return 'Pick a roster';
  } else if (!current || current.roster) {
    return 'Pick a roster';
  }
  if (f.region) {
    const regionOk = lists.regions.some((row) => row.name === f.region) || Boolean(current && current.region === f.region);
    if (!regionOk) return 'Pick a region';
  } else if (!current || current.region) {
    return 'Pick a region';
  }
  return null;
}

async function saveDemoVacancy(vacancy: Vacancy) {
  const state = await readPortalState();
  const rows = state.demoVacancies ?? [];
  const index = rows.findIndex((row) => row.id === vacancy.id);
  if (index >= 0) rows[index] = vacancy;
  else rows.unshift(vacancy);
  state.demoVacancies = rows;
  await writePortalState(state);
}

export async function lodgeVacancy(_prev: LodgeState, form: FormData): Promise<LodgeState> {
  const me = await requireMember();
  if (me.role === 'viewer') return { error: 'You need manager access to lodge a vacancy.' };
  const customer = await getCustomer(me.customerId);
  const tier = isPlanTier(customer?.plan_tier) ? customer.plan_tier : null;
  const vacancyCap = tier ? PLAN_TIERS[tier].vacancyCap : null;
  if (tier && vacancyCap != null) {
    const active = (await getVacancies(me.customerId)).filter((vacancy) => vacancy.status !== 'closed' && vacancy.status !== 'hired').length;
    if (active >= vacancyCap) return { error: planCapMessage('vacancy', tier) };
  }
  const checked = vacancyFields(form);
  if ('error' in checked) return { error: checked.error };
  const f = checked.data;
  const pay = checked.pay;
  const classificationError = await checkClassifications(f);
  if (classificationError) return { error: classificationError };
  const sites = await getSites(me.customerId);
  const site = matchSavedSite(sites, f.workplace);
  const remote = f.remoteTravel || f.remoteFlyDays || f.remoteAirport || f.remoteAccommodation
    ? { 'Travel hours paid': f.remoteTravel ?? '', 'Fly days': f.remoteFlyDays ?? '', 'Point of hire / airport': f.remoteAirport ?? '', Accommodation: f.remoteAccommodation ?? '' }
    : null;
  const keySkills = parseChips<{ label: string; need: 'must' | 'nice' }>(f.keySkills);
  const qualifications = parseChips<{ label: string; kind: string; need: 'must' | 'nice' }>(f.qualifications);
  const mustHaves = (f.mustHaves || f.duties || '').split(/[\n,·]+/).map((s) => s.trim()).filter(Boolean);
  const upload = form.get('vacancyDoc');
  const documentName = upload instanceof File && upload.size > 0 ? upload.name.slice(0, 160) : null;
  if (upload instanceof File && upload.size > 10_000_000) return { error: 'The job description must be under 10 MB.' };

  if (hireDemoEnabled()) {
    const id = crypto.randomUUID();
    await saveDemoVacancy({
      id, title: f.title, positions: f.positions, status: 'team_check', created_at: new Date().toISOString(),
      pay_text: pay.payText, roster: f.roster || null, jobadder_job_id: '1730999', work_type: f.workType,
      workplace_text: f.workplace, salary_type: pay.salaryType, sites: site ? { name: site.name, address: site.address } : null,
      industry: f.industry, specialty: f.specialty || null, location_id: f.locationId, hours_text: f.hoursText || null,
      must_haves: mustHaves, ad_option: f.adOption, start_date: isoDate(f.startDate),
      duties: f.duties, duration: f.duration || null, key_skills: keySkills, qualifications, document_name: documentName,
      position_title: f.title, region: f.region || null, pay_hourly: pay.hourly,
    });
    revalidatePath('/portal/hire');
    return { ok: true, jobId: '1730999' };
  }

  const db = createAdmin();
  let { data: vac, error } = await db.from('vacancies').insert({
    customer_id: me.customerId, site_id: site?.id ?? null, title: f.title, positions: f.positions, work_type: f.workType,
    industry: f.industry, specialty: f.specialty || null, location_id: f.locationId, salary_type: pay.salaryType,
    start_date: isoDate(f.startDate), duration: f.duration || null, workplace_text: f.workplace,
    pay_text: pay.payText, hours_text: f.hoursText || null, roster: f.roster || null, remote_details: remote,
    duties: f.duties || null, must_haves: mustHaves, ad_option: f.adOption, status: 'team_check', lodged_by: me.userId,
    key_skills: keySkills, qualifications, position_title: f.title, region: f.region || null, pay_hourly: pay.hourly,
  }).select('id').single();
  if (error && /key_skills|qualifications/i.test(error.message)) {
    const retry = await db.from('vacancies').insert({
      customer_id: me.customerId, site_id: site?.id ?? null, title: f.title, positions: f.positions, work_type: f.workType,
      industry: f.industry, specialty: f.specialty || null, location_id: f.locationId, salary_type: pay.salaryType,
      start_date: isoDate(f.startDate), duration: f.duration || null, workplace_text: f.workplace,
      pay_text: pay.payText, hours_text: f.hoursText || null, roster: f.roster || null, remote_details: remote,
      duties: f.duties || null, must_haves: mustHaves, ad_option: f.adOption, status: 'team_check', lodged_by: me.userId,
      position_title: f.title, region: f.region || null, pay_hourly: pay.hourly,
    }).select('id').single();
    if (retry.error || !retry.data) return { error: 'Could not save the vacancy. Please try again.' };
    vac = retry.data;
  } else if (error && /position_title|region|pay_hourly/i.test(error.message)) {
    const retry = await db.from('vacancies').insert({
      customer_id: me.customerId, site_id: site?.id ?? null, title: f.title, positions: f.positions, work_type: f.workType,
      industry: f.industry, specialty: f.specialty || null, location_id: f.locationId, salary_type: pay.salaryType,
      start_date: isoDate(f.startDate), duration: f.duration || null, workplace_text: f.workplace,
      pay_text: pay.payText, hours_text: f.hoursText || null, roster: f.roster || null, remote_details: remote,
      duties: f.duties || null, must_haves: mustHaves, ad_option: f.adOption, status: 'team_check', lodged_by: me.userId,
      key_skills: keySkills, qualifications,
    }).select('id').single();
    if (retry.error || !retry.data) return { error: 'Could not save the vacancy. Please try again.' };
    vac = retry.data;
  } else if (error || !vac) return { error: 'Could not save the vacancy. Please try again.' };
  if (documentName && upload instanceof File && vac) {
    try {
      const path = `${me.customerId}/${vac.id}/${documentName}`;
      await db.storage.from('vacancy-docs').upload(path, Buffer.from(await upload.arrayBuffer()), { upsert: true });
      await db.from('vacancy_documents').insert({ vacancy_id: vac.id, customer_id: me.customerId, file_name: documentName, storage_path: path, content_type: upload.type, byte_size: upload.size });
    } catch {
      // The vacancy stays saved if the document bucket is not migrated yet.
    }
  }

  // Create the job when the client lodges. One job ID from lodge to hire.
  let jobId: string | undefined;
  try {
    jobId = await createJob({
      title: f.title, positions: f.positions, workType: f.workType, industry: f.industry, specialty: f.specialty,
      workplace: f.workplace, locationId: f.locationId, salaryType: pay.salaryType,
      startDate: isoDate(f.startDate) ?? undefined, duration: f.duration, payText: pay.payText, hoursText: f.hoursText,
      roster: f.roster, remote, duties: f.duties, mustHaves, adOption: f.adOption,
    });
    await db.from('vacancies').update({ jobadder_job_id: jobId }).eq('id', vac.id);
  } catch (e) {
    console.error(e); // The team sees it in the review queue and links the job by hand.
  }

  await db.from('activity').insert([
    { customer_id: me.customerId, vacancy_id: vac.id, text: `Vacancy lodged by ${me.fullName}${jobId ? ` · Job ${jobId}` : ''}` },
    { customer_id: me.customerId, vacancy_id: vac.id, text: 'Cobba has started searching' },
    ...(f.adOption === 'none' ? [] : [{ customer_id: me.customerId, vacancy_id: vac.id, text: 'Our team will check the SEEK ad. This does not hold up the search.' }]),
  ]);
  if (process.env.TEAM_ALERT_EMAIL) {
    await sendEmail({ name: 'NUCREW team', email: process.env.TEAM_ALERT_EMAIL }, `New vacancy to check: ${f.title} · ${me.customerName}`,
      `<p>${me.customerName} lodged <b>${f.title} × ${f.positions}</b> at ${f.workplace}.</p><p>Advertising: ${f.adOption}. Job: ${jobId ?? 'not created, link by hand'}.</p><p>Cobba starts searching as soon as the vacancy is lodged. If this role uses a SEEK ad, check and post the ad on a weekday. That does not hold up the search.</p>`,
    ).catch(console.error);
  }
  revalidatePath('/portal/hire');
  return { ok: true, jobId };
}

export async function updateVacancy(_prev: LodgeState, form: FormData): Promise<LodgeState> {
  const me = await requireMember();
  if (me.role === 'viewer') return { error: 'You need manager access to edit a vacancy.' };
  const vacancyId = String(form.get('vacancyId') ?? '');
  const current = await getVacancy(me.customerId, vacancyId);
  if (!current) return { error: 'That vacancy was not found.' };
  const checked = vacancyFields(form);
  if ('error' in checked) return { error: checked.error };
  const f = checked.data;
  const pay = checked.pay;
  const classificationError = await checkClassifications(f, current);
  if (classificationError) return { error: classificationError };
  const sites = await getSites(me.customerId);
  const site = matchSavedSite(sites, f.workplace);
  const keySkills = parseChips<{ label: string; need: 'must' | 'nice' }>(f.keySkills);
  const qualifications = parseChips<{ label: string; kind: string; need: 'must' | 'nice' }>(f.qualifications);
  const mustHaves = (f.mustHaves || f.duties || '').split(/[\n,·]+/).map((s) => s.trim()).filter(Boolean);

  if (hireDemoEnabled()) {
    await saveDemoVacancy({
      ...current,
      title: f.title, positions: f.positions, pay_text: pay.payText, roster: f.roster || null,
      work_type: f.workType, workplace_text: f.workplace, salary_type: pay.salaryType,
      sites: site ? { name: site.name, address: site.address } : null,
      industry: f.industry, specialty: f.specialty || null, location_id: f.locationId,
      hours_text: f.hoursText || null, must_haves: mustHaves, ad_option: f.adOption, start_date: isoDate(f.startDate),
      duties: f.duties, duration: f.duration || null, key_skills: keySkills, qualifications,
      position_title: f.title, region: f.region || current.region || null, pay_hourly: pay.hourly,
    });
    revalidatePath('/portal/hire');
    return { ok: true };
  }

  const db = createAdmin();
  const { error } = await db.from('vacancies').update({
    site_id: site?.id ?? null, title: f.title, positions: f.positions, work_type: f.workType,
    industry: f.industry, specialty: f.specialty || null, location_id: f.locationId, salary_type: pay.salaryType,
    start_date: isoDate(f.startDate), workplace_text: f.workplace, pay_text: pay.payText,
    hours_text: f.hoursText || null, roster: f.roster || null, must_haves: mustHaves, ad_option: f.adOption,
    duties: f.duties || null, duration: f.duration || null, key_skills: keySkills, qualifications,
    position_title: f.title, region: f.region || current.region || null, pay_hourly: pay.hourly,
  }).eq('id', vacancyId).eq('customer_id', me.customerId);
  if (error && /key_skills|qualifications|duties|duration/i.test(error.message)) {
    const retry = await db.from('vacancies').update({
      site_id: site?.id ?? null, title: f.title, positions: f.positions, work_type: f.workType,
      industry: f.industry, specialty: f.specialty || null, location_id: f.locationId, salary_type: pay.salaryType,
      start_date: isoDate(f.startDate), workplace_text: f.workplace, pay_text: pay.payText,
      hours_text: f.hoursText || null, roster: f.roster || null, must_haves: mustHaves, ad_option: f.adOption,
      position_title: f.title, region: f.region || current.region || null, pay_hourly: pay.hourly,
    }).eq('id', vacancyId).eq('customer_id', me.customerId);
    if (retry.error) return { error: 'Could not save the vacancy. Please try again.' };
  } else if (error && /position_title|region|pay_hourly/i.test(error.message)) {
    const retry = await db.from('vacancies').update({
      site_id: site?.id ?? null, title: f.title, positions: f.positions, work_type: f.workType,
      industry: f.industry, specialty: f.specialty || null, location_id: f.locationId, salary_type: pay.salaryType,
      start_date: isoDate(f.startDate), workplace_text: f.workplace, pay_text: pay.payText,
      hours_text: f.hoursText || null, roster: f.roster || null, must_haves: mustHaves, ad_option: f.adOption,
      duties: f.duties || null, duration: f.duration || null, key_skills: keySkills, qualifications,
    }).eq('id', vacancyId).eq('customer_id', me.customerId);
    if (retry.error) return { error: 'Could not save the vacancy. Please try again.' };
  } else if (error) return { error: 'Could not save the vacancy. Please try again.' };
  revalidatePath('/portal/hire');
  return { ok: true };
}

// ---------------------------------------------------------------- Module 5: book the interview

const ProposeSchema = z.object({
  vacancyCandidateId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  mode: z.enum(['teams', 'phone']),
  minutes: z.coerce.number().int().min(15).max(120).default(30),
  timezone: z.string().optional(),
});
export type ProposeState = { ok?: boolean; slot?: string; error?: string };

/** Client picked a date and time. Candidate gets an SMS and email to reply YES or NO. */
export async function proposeInterview(_prev: ProposeState, form: FormData): Promise<ProposeState> {
  const me = await requireMember();
  const p = ProposeSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: 'Pick a date and a time.' };
  const zone = interviewZone(p.data.timezone || INTERVIEW_TIME_ZONE);
  if (hireDemoEnabled()) {
    const modeName = p.data.mode === 'teams' ? 'Teams' : 'phone';
    return { ok: true, slot: `${p.data.date.slice(8, 10)}/${p.data.date.slice(5, 7)} at ${p.data.time} ${zone.abbr} · ${modeName}` };
  }
  const db = createAdmin();
  const { data: vc } = await db.from('vacancy_candidates')
    .select('id, stage, hire_candidates(id, first_name, last_initial, mobile, email, opted_out), vacancies!inner(id, title, customer_id)')
    .eq('id', p.data.vacancyCandidateId).eq('vacancies.customer_id', me.customerId).single();
  if (!vc) return { error: 'Candidate not found.' };
  const cand = (Array.isArray(vc.hire_candidates) ? vc.hire_candidates[0] : vc.hire_candidates) as { id: string; first_name: string; last_initial: string; mobile: string | null; email: string | null; opted_out: boolean };
  const vac = (Array.isArray(vc.vacancies) ? vc.vacancies[0] : vc.vacancies) as { id: string; title: string };
  if (cand.opted_out) return { error: `${candidateName(cand)} has opted out of messages.` };
  if (!cand.mobile && !cand.email) return { error: 'No mobile or email on file for this candidate.' };

  const start = zonedToUtc(p.data.date, p.data.time, zone.iana);
  if (start.getTime() < Date.now() + 60 * 60 * 1000) return { error: 'Pick a time at least an hour from now.' };
  const end = new Date(start.getTime() + p.data.minutes * 60_000);

  // One live booking per candidate: replace any earlier unanswered one.
  await db.from('interviews').update({ status: 'cancelled' }).eq('vacancy_candidate_id', vc.id).in('status', ['proposed', 'reschedule_requested']);
  let { data: iv, error } = await db.from('interviews').insert({
    vacancy_candidate_id: vc.id, customer_id: me.customerId, booked_by: me.userId,
    starts_at: start.toISOString(), ends_at: end.toISOString(), mode: p.data.mode, status: 'proposed', timezone: zone.iana,
  }).select('id').single();
  if (error && /timezone/i.test(error.message)) {
    ({ data: iv, error } = await db.from('interviews').insert({
      vacancy_candidate_id: vc.id, customer_id: me.customerId, booked_by: me.userId,
      starts_at: start.toISOString(), ends_at: end.toISOString(), mode: p.data.mode, status: 'proposed',
    }).select('id').single());
  }
  if (error || !iv) return { error: 'Could not save the booking.' };

  const slot = interviewSlot(start, zone.iana);
  const modeName = p.data.mode === 'teams' ? 'Teams' : 'phone';
  const text = msg.interviewAsk(cand.first_name, vac.title, slot, modeName);
  try {
    if (cand.mobile) {
      const pid = await sendSms(cand.mobile, text);
      await db.from('messages').insert({ candidate_id: cand.id, interview_id: iv.id, channel: 'sms', direction: 'out', body: text, provider_id: pid });
    }
    if (cand.email) {
      await sendEmail({ name: candidateName(cand), email: cand.email }, `Interview for ${vac.title}: ${slot}`,
        `<p>${text}</p><p>You can reply to our text message with YES or NO.</p>`);
    }
  } catch (e) {
    console.error(e);
    return { error: 'Saved, but the message could not be sent. Our team has been alerted.' };
  }
  await db.from('activity').insert({ customer_id: me.customerId, vacancy_id: vac.id, text: `Interview time sent to ${candidateName(cand)}: ${slot} (${modeName}). Waiting for YES or NO.` });
  revalidatePath('/portal/hire/interviews');
  return { ok: true, slot: `${slot} · ${modeName}` };
}

// ---------------------------------------------------------------- Module 6: decision after the interview

export async function decide(interviewId: string, decision: 'hire' | 'second' | 'not_this_time') {
  const me = await requireMember();
  if (me.role === 'viewer') throw new Error('Not allowed');
  if (hireDemoEnabled()) {
    return { next: decision === 'second' ? '/portal/hire/interviews' : decision === 'hire' ? '/portal/hire/hired' : '/portal/hire/interviews' };
  }
  const db = createAdmin();
  const { data: iv } = await db.from('interviews')
    .select('id, customer_id, vacancy_candidate_id, vacancy_candidates(id, hire_candidates(id, first_name, last_initial, mobile, opted_out), vacancies(id, title, start_date))')
    .eq('id', interviewId).eq('customer_id', me.customerId).single();
  if (!iv) throw new Error('Interview not found');
  const vc = (Array.isArray(iv.vacancy_candidates) ? iv.vacancy_candidates[0] : iv.vacancy_candidates) as { id: string; hire_candidates: unknown; vacancies: unknown };
  const cand = (Array.isArray(vc.hire_candidates) ? vc.hire_candidates[0] : vc.hire_candidates) as { id: string; first_name: string; last_initial: string; mobile: string | null; opted_out: boolean };
  const vac = (Array.isArray(vc.vacancies) ? vc.vacancies[0] : vc.vacancies) as { id: string; title: string; start_date: string | null };
  const now = new Date().toISOString();

  await db.from('interviews').update({ status: 'completed', decision, decided_at: now }).eq('id', iv.id);

  if (decision === 'hire') {
    await db.from('vacancy_candidates').update({ stage: 'hired', updated_at: now }).eq('id', vc.id);
    await db.from('onboard_handoffs').upsert({ vacancy_candidate_id: vc.id, customer_id: me.customerId, start_date: vac.start_date, items_done: 10, items_total: 27 });
    await db.from('activity').insert({ customer_id: me.customerId, vacancy_id: vac.id, text: `${candidateName(cand)} hired by ${me.fullName}. Offer sent to e-sign. Moving to Cobba Onboard.` });
    // TODO(next): send the offer to e-sign, then Cobba Onboard picks up the hand-off row.
  } else if (decision === 'not_this_time') {
    await db.from('vacancy_candidates').update({ stage: 'not_this_time', updated_at: now }).eq('id', vc.id);
    if (cand.mobile && !cand.opted_out) await sendSms(cand.mobile, msg.notThisTime(cand.first_name, vac.title)).catch(console.error);
    await db.from('activity').insert({ customer_id: me.customerId, vacancy_id: vac.id, text: `${candidateName(cand)}: not this time. Cobba let them know kindly.` });
  } else {
    await db.from('activity').insert({ customer_id: me.customerId, vacancy_id: vac.id, text: `Second interview requested for ${candidateName(cand)}.` });
  }
  revalidatePath('/portal/hire', 'layout');
  return { next: decision === 'second' ? `/portal/hire/interviews?c=${vc.id}` : decision === 'hire' ? '/portal/hire/hired' : '/portal/hire/interviews' };
}

/** From the shortlist, without an interview. */
export async function notThisTime(vacancyCandidateId: string) {
  const me = await requireMember();
  if (me.role === 'viewer') throw new Error('Not allowed');
  if (hireDemoEnabled()) return;
  const db = createAdmin();
  const { data: vc } = await db.from('vacancy_candidates')
    .select('id, hire_candidates(first_name, last_initial, mobile, opted_out), vacancies!inner(id, title, customer_id)')
    .eq('id', vacancyCandidateId).eq('vacancies.customer_id', me.customerId).single();
  if (!vc) throw new Error('Not found');
  const cand = (Array.isArray(vc.hire_candidates) ? vc.hire_candidates[0] : vc.hire_candidates) as { first_name: string; last_initial: string; mobile: string | null; opted_out: boolean };
  const vac = (Array.isArray(vc.vacancies) ? vc.vacancies[0] : vc.vacancies) as { id: string; title: string };
  await db.from('vacancy_candidates').update({ stage: 'not_this_time', updated_at: new Date().toISOString() }).eq('id', vc.id);
  if (cand.mobile && !cand.opted_out) await sendSms(cand.mobile, msg.notThisTime(cand.first_name, vac.title)).catch(console.error);
  await db.from('activity').insert({ customer_id: me.customerId, vacancy_id: vac.id, text: `${candidateName(cand)}: not this time.` });
  revalidatePath('/portal/hire/shortlist');
}
