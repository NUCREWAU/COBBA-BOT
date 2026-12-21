'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createAdmin } from './admin';
import { DEMO_SITES } from './demo';
import { hireDemoEnabled } from './demo-flag';
import type { OnboardPerson } from './data';
import { requireMember } from './session';

export type OnboardState = { ok?: boolean; name?: string; error?: string };

const NewHireSchema = z.object({
  firstName: z.string().trim().min(1, 'Add a first name').max(80),
  surname: z.string().trim().min(1, 'Add a surname').max(80),
  mobile: z.string().trim().min(8, 'Add a mobile for SMS').max(40),
  email: z.string().trim().email('Use an email address').max(200),
  role: z.string().trim().min(2, 'Add the position').max(100),
  workType: z.enum(['permanent', 'contract', 'temp', 'casual']),
  roster: z.string().trim().max(80).optional(),
  siteId: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, 'Pick a workplace'),
  startDate: z.string().trim().regex(/^\d{2}\/\d{2}\/\d{4}$/, 'Use DD/MM/YYYY for the start date'),
});

function isoDate(value: string) {
  const au = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!au) return null;
  const day = Number(au[1]);
  const month = Number(au[2]);
  const year = Number(au[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${au[3]}-${au[2]}-${au[1]}`;
}

function refreshOnboard() {
  revalidatePath('/portal/onboard', 'layout');
  revalidatePath('/portal/hire/hired');
}

/** Copy a hired Cobba Hire candidate into Cobba Onboard. Existing hand-offs are left as they are. */
export async function addToOnboard(vacancyCandidateId: string) {
  const me = await requireMember();
  if (me.role === 'viewer') throw new Error('Not allowed');
  if (hireDemoEnabled()) redirect(`/portal/onboard/mobilising?c=${vacancyCandidateId}&carried=hire`);
  const db = createAdmin();
  const { data: vc } = await db.from('vacancy_candidates')
    .select('id, stage, vacancies!inner(id, customer_id, start_date, title)')
    .eq('id', vacancyCandidateId)
    .eq('vacancies.customer_id', me.customerId)
    .maybeSingle();
  if (!vc) throw new Error('That hire was not found.');
  const vacancy = (Array.isArray(vc.vacancies) ? vc.vacancies[0] : vc.vacancies) as { id: string; start_date: string | null; title: string };
  const { data: existing } = await db.from('onboard_handoffs').select('vacancy_candidate_id').eq('vacancy_candidate_id', vc.id).maybeSingle();
  if (!existing) {
    const { error } = await db.from('onboard_handoffs').insert({
      vacancy_candidate_id: vc.id,
      customer_id: me.customerId,
      start_date: vacancy.start_date,
      items_done: 10,
      items_total: 27,
    });
    if (error) throw new Error('Could not add this hire to Cobba Onboard.');
    await db.from('vacancy_candidates').update({ stage: 'hired', updated_at: new Date().toISOString() }).eq('id', vc.id);
    await db.from('activity').insert({
      customer_id: me.customerId,
      vacancy_id: vacancy.id,
      text: `${me.fullName} added a hire to Cobba Onboard. Contact details, role, site and start date were carried over.`,
    });
  }
  refreshOnboard();
  redirect(`/portal/onboard/mobilising?c=${vc.id}&carried=hire`);
}

export async function addNewHire(_prev: OnboardState, form: FormData): Promise<OnboardState> {
  const me = await requireMember();
  if (me.role === 'viewer') return { error: 'You need manager access to add a new hire.' };
  const parsed = NewHireSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  const hire = parsed.data;
  const start = isoDate(hire.startDate);
  if (!start) return { error: 'Use DD/MM/YYYY for the start date.' };

  if (hireDemoEnabled()) {
    const site = DEMO_SITES.find((row) => row.id === hire.siteId);
    if (!site) return { error: 'Pick a saved workplace.' };
    const jar = await cookies();
    const raw = jar.get('cobba_onboard_demo')?.value;
    let extra: OnboardPerson[] = [];
    if (raw) {
      try { extra = JSON.parse(raw) as OnboardPerson[]; } catch { extra = []; }
    }
    const person: OnboardPerson = {
      id: crypto.randomUUID(),
      hired_at: new Date().toISOString(),
      start_date: start,
      items_done: 0,
      items_total: 27,
      candidate: { first_name: hire.firstName, last_initial: hire.surname.slice(0, 1).toUpperCase(), mobile: hire.mobile, email: hire.email },
      role: hire.role,
      site: site.name,
      source: 'standalone',
      work_type: hire.workType,
      roster: hire.roster || null,
    };
    jar.set('cobba_onboard_demo', JSON.stringify([person, ...extra].slice(0, 12)), { path: '/', sameSite: 'lax', httpOnly: true });
    refreshOnboard();
    return { ok: true, name: `${hire.firstName} ${hire.surname.slice(0, 1).toUpperCase()}.` };
  }

  const db = createAdmin();
  const { data: site } = await db.from('hire_sites').select('id, name').eq('id', hire.siteId).eq('customer_id', me.customerId).maybeSingle();
  if (!site) return { error: 'Pick a saved workplace.' };

  const created = await db.from('vacancies').insert({
    customer_id: me.customerId,
    site_id: site.id,
    title: hire.role,
    positions: 1,
    work_type: hire.workType,
    roster: hire.roster || null,
    industry: 'Onboarding',
    specialty: 'standalone-onboard',
    pay_text: 'As agreed',
    ad_option: 'none',
    status: 'closed',
    start_date: start,
    lodged_by: me.userId,
  }).select('id').single();
  if (created.error || !created.data) return { error: 'Could not start this onboarding.' };
  const vacancyId = created.data.id;

  const candidate = await db.from('hire_candidates').insert({
    first_name: hire.firstName,
    last_initial: hire.surname.slice(0, 1).toUpperCase(),
    mobile: hire.mobile,
    email: hire.email,
  }).select('id').single();
  if (candidate.error || !candidate.data) return { error: 'Could not save the new hire.' };

  const link = await db.from('vacancy_candidates').insert({
    vacancy_id: vacancyId,
    candidate_id: candidate.data.id,
    stage: 'hired',
  }).select('id').single();
  if (link.error || !link.data) return { error: 'Could not add the new hire to Cobba Onboard.' };

  const handoff = await db.from('onboard_handoffs').insert({
    vacancy_candidate_id: link.data.id,
    customer_id: me.customerId,
    start_date: start,
    items_done: 0,
    items_total: 27,
  });
  if (handoff.error) return { error: 'The new hire was saved, but Cobba Onboard could not start.' };

  await db.from('activity').insert({
    customer_id: me.customerId,
    vacancy_id: vacancyId,
    text: `${hire.firstName} ${hire.surname.slice(0, 1).toUpperCase()}. added to Cobba Onboard as ${hire.role} at ${site.name}. Cobba will chase by SMS and email.`,
  });
  refreshOnboard();
  return { ok: true, name: `${hire.firstName} ${hire.surname.slice(0, 1).toUpperCase()}.` };
}
