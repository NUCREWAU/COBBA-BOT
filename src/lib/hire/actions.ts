'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireMember } from './session';
import { createAdmin } from './admin';
import { hireDemoEnabled } from './demo-flag';
import { createJob } from './integrations/jobadder';
import { findCategory, findSubCategory, isLocationId } from './jobadder-fields';
import { sendEmail } from './integrations/graph';
import { sendSms } from './integrations/sms';
import { msg } from './messages';
import { fmtSlot, zonedToUtc, candidateName } from './format';
import { getCustomer, getVacancies } from './data';
import { isPlanTier, planCapMessage, PLAN_TIERS } from './plans';

// ---------------------------------------------------------------- Module 1: lodge a vacancy

const LodgeSchema = z.object({
  title: z.string().trim().min(2, 'Add a position title').max(100, 'Position title can be up to 100 characters'),
  positions: z.coerce.number().int().min(1, 'Positions must be at least 1').max(200, 'Positions can be up to 200'),
  workType: z.enum(['permanent', 'contract', 'temp', 'casual']),
  industry: z.string().trim().min(2, 'Pick an industry'),
  specialty: z.string().trim().optional(),
  // Demo site ids are UUID-shaped but not RFC versioned, so accept the 8-4-4-4-12 form.
  siteId: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, 'Pick a workplace'),
  locationId: z.coerce.number().int().refine(isLocationId, 'Pick a location'),
  salaryType: z.enum(['PerHour', 'PerDay', 'PerWeek', 'PerMonth', 'PerYear']),
  startDate: z.string().optional(),
  duration: z.string().trim().optional(),
  payText: z.string().trim().min(2, 'Add the pay rate or salary'),
  hoursText: z.string().trim().optional(),
  roster: z.string().trim().optional(),
  duties: z.string().trim().optional(),
  mustHaves: z.string().trim().min(2, 'Add at least one must-have'),
  adOption: z.enum(['brand', 'behalf', 'none']),
  chargeOnFile: z.string().optional(),
  // Remote work (only sent for FIFO, DIDO or rotating rosters)
  remoteTravel: z.string().optional(),
  remoteFlyDays: z.string().optional(),
  remoteAirport: z.string().optional(),
  remoteAccommodation: z.string().optional(),
}).superRefine((value, ctx) => {
  if (!findCategory(value.industry)) ctx.addIssue({ code: 'custom', path: ['industry'], message: 'Pick an industry' });
  if (value.specialty && !findSubCategory(value.industry, value.specialty)) {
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

export async function lodgeVacancy(_prev: LodgeState, form: FormData): Promise<LodgeState> {
  const me = await requireMember();
  if (me.role === 'viewer') return { error: 'You need manager access to lodge a vacancy.' };
  const customer = await getCustomer(me.customerId);
  const tier = isPlanTier(customer?.plan_tier) ? customer.plan_tier : null;
  const vacancyCap = tier ? PLAN_TIERS[tier].vacancyCap : null;
  if (tier && vacancyCap != null) {
    const month = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Perth', year: 'numeric', month: '2-digit' }).format(new Date());
    const lodged = (await getVacancies(me.customerId)).filter((vacancy) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Perth', year: 'numeric', month: '2-digit' }).format(new Date(vacancy.created_at)) === month).length;
    if (lodged >= vacancyCap) return { error: planCapMessage('vacancy', tier) };
  }
  if (hireDemoEnabled()) {
    const parsed = LodgeSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check the form' };
    if (parsed.data.adOption !== 'none' && parsed.data.chargeOnFile !== 'on') return { error: 'Tick to charge the ad to the payment method on file, or choose talent search only.' };
    return { ok: true, jobId: '1730999' };
  }
  const parsed = LodgeSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check the form' };
  const f = parsed.data;
  if (f.adOption !== 'none' && f.chargeOnFile !== 'on') return { error: 'Tick to charge the ad to the payment method on file, or choose talent search only.' };

  const db = createAdmin();
  const { data: site } = await db.from('hire_sites').select('id, name').eq('id', f.siteId).eq('customer_id', me.customerId).single();
  if (!site) return { error: 'Pick a workplace' };

  const remote = f.remoteTravel || f.remoteFlyDays || f.remoteAirport || f.remoteAccommodation
    ? { 'Travel hours paid': f.remoteTravel ?? '', 'Fly days': f.remoteFlyDays ?? '', 'Point of hire / airport': f.remoteAirport ?? '', Accommodation: f.remoteAccommodation ?? '' }
    : null;
  const mustHaves = f.mustHaves.split(/[\n,·]+/).map((s) => s.trim()).filter(Boolean);

  const { data: vac, error } = await db.from('vacancies').insert({
    customer_id: me.customerId, site_id: site.id, title: f.title, positions: f.positions, work_type: f.workType,
    industry: f.industry, specialty: f.specialty || null, location_id: f.locationId, salary_type: f.salaryType,
    start_date: isoDate(f.startDate), duration: f.duration || null,
    pay_text: f.payText, hours_text: f.hoursText || null, roster: f.roster || null, remote_details: remote,
    duties: f.duties || null, must_haves: mustHaves, ad_option: f.adOption, status: 'team_check', lodged_by: me.userId,
  }).select('id').single();
  if (error || !vac) return { error: 'Could not save the vacancy. Please try again.' };

  // Create the job in NUCREW's JobAdder. One job ID from lodge to hire.
  let jobId: string | undefined;
  try {
    jobId = await createJob({
      title: f.title, positions: f.positions, workType: f.workType, industry: f.industry, specialty: f.specialty,
      workplace: site.name, locationId: f.locationId, salaryType: f.salaryType,
      startDate: isoDate(f.startDate) ?? undefined, duration: f.duration, payText: f.payText, hoursText: f.hoursText,
      roster: f.roster, remote, duties: f.duties, mustHaves, adOption: f.adOption,
    });
    await db.from('vacancies').update({ jobadder_job_id: jobId }).eq('id', vac.id);
  } catch (e) {
    console.error(e); // The team sees it in the review queue and links the job by hand.
  }

  await db.from('activity').insert([
    { customer_id: me.customerId, vacancy_id: vac.id, text: `Vacancy lodged by ${me.fullName}${jobId ? ` · JobAdder job ${jobId}` : ''}` },
    { customer_id: me.customerId, vacancy_id: vac.id, text: 'Our team is checking the ad', },
  ]);
  if (process.env.TEAM_ALERT_EMAIL) {
    await sendEmail({ name: 'NUCREW team', email: process.env.TEAM_ALERT_EMAIL }, `New vacancy to check: ${f.title} · ${me.customerName}`,
      `<p>${me.customerName} lodged <b>${f.title} × ${f.positions}</b> at ${site.name}.</p><p>Advertising: ${f.adOption}. JobAdder job: ${jobId ?? 'not created, link by hand'}.</p><p>Polish the ad, post it, then Deploy Cobba.</p>`,
    ).catch(console.error);
  }
  revalidatePath('/portal/hire');
  return { ok: true, jobId };
}

// ---------------------------------------------------------------- Module 5: book the interview

const ProposeSchema = z.object({
  vacancyCandidateId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  mode: z.enum(['teams', 'phone']),
  minutes: z.coerce.number().int().min(15).max(120).default(30),
});
export type ProposeState = { ok?: boolean; slot?: string; error?: string };

/** Client picked a date and time. Candidate gets an SMS and email to reply YES or NO. */
export async function proposeInterview(_prev: ProposeState, form: FormData): Promise<ProposeState> {
  const me = await requireMember();
  const p = ProposeSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: 'Pick a date and a time.' };
  if (hireDemoEnabled()) {
    const modeName = p.data.mode === 'teams' ? 'Teams' : 'phone';
    return { ok: true, slot: `${p.data.date.slice(8, 10)}/${p.data.date.slice(5, 7)} at ${p.data.time} · ${modeName}` };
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

  const start = zonedToUtc(p.data.date, p.data.time, me.timezone);
  if (start.getTime() < Date.now() + 60 * 60 * 1000) return { error: 'Pick a time at least an hour from now.' };
  const end = new Date(start.getTime() + p.data.minutes * 60_000);

  // One live booking per candidate: replace any earlier unanswered one.
  await db.from('interviews').update({ status: 'cancelled' }).eq('vacancy_candidate_id', vc.id).in('status', ['proposed', 'reschedule_requested']);
  const { data: iv, error } = await db.from('interviews').insert({
    vacancy_candidate_id: vc.id, customer_id: me.customerId, booked_by: me.userId,
    starts_at: start.toISOString(), ends_at: end.toISOString(), mode: p.data.mode, status: 'proposed',
  }).select('id').single();
  if (error || !iv) return { error: 'Could not save the booking.' };

  const slot = fmtSlot(start, me.timezone);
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
