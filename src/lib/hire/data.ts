import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { hireDemoEnabled } from './demo-flag';
import { DEMO_ACTIVITY, DEMO_CUSTOMER, DEMO_FUNNELS, DEMO_HIRED, DEMO_INTERVIEWS, DEMO_ONBOARD_FEED, DEMO_ONBOARD_TODAY, DEMO_OVERVIEW_ACTIVITY, DEMO_RECEIPTS, DEMO_SHORTLIST, DEMO_STAGE_CANDIDATES, DEMO_SITES, DEMO_VACANCIES } from './demo';
import { createAdminClient } from '@/lib/supabase/admin';
import type { CandidateCv } from './cv';
import type { BillingReceipt, HireCustomer } from './customer';

export const VACANCY_STEPS = ['Lodged', 'Searching', 'Team checks ad', 'Shortlist', 'Interview', 'Hired'] as const
const STATUS_INDEX: Record<string, number> = { lodged: 0, searching: 1, team_check: 1, shortlist: 3, interview: 4, hired: 5, closed: 5 };
export const stepIndex = (status: string) => STATUS_INDEX[status] ?? 0;

export type Vacancy = {
  id: string; title: string; positions: number; status: string; created_at: string; pay_text: string; roster: string | null;
  jobadder_job_id: string | null; work_type?: string | null; workplace_text?: string | null; salary_type?: string | null;
  sites: { name: string; address?: string | null } | null;
  industry?: string | null; specialty?: string | null; location_id?: number | null; hours_text?: string | null;
  must_haves?: string[] | null; ad_option?: 'brand' | 'behalf' | 'none' | null; start_date?: string | null;
  duties?: string | null; duration?: string | null;
  key_skills?: { label: string; need: 'must' | 'nice' }[] | null;
  qualifications?: { label: string; kind: string; need: 'must' | 'nice' }[] | null;
  document_name?: string | null;
  position_title?: string | null; region?: string | null; pay_hourly?: number | null;
};
export type Funnel = { found: number; screened: number; contacted: number; interested: number; shortlisted: number };

function one<T>(x: T | T[] | null | undefined): T | null {
  return Array.isArray(x) ? (x[0] ?? null) : (x ?? null);
}

const VACANCY_COLUMNS = 'id, title, positions, status, created_at, pay_text, roster, jobadder_job_id, work_type, workplace_text, salary_type, industry, specialty, location_id, hours_text, must_haves, ad_option, start_date, duties, duration, key_skills, qualifications, position_title, region, pay_hourly, hire_sites(name, address)';
const VACANCY_COLUMNS_JOBS = 'id, title, positions, status, created_at, pay_text, roster, jobadder_job_id, work_type, workplace_text, salary_type, industry, specialty, location_id, hours_text, must_haves, ad_option, start_date, duties, duration, key_skills, qualifications, hire_sites(name, address)';
const VACANCY_COLUMNS_WORKPLACE = 'id, title, positions, status, created_at, pay_text, roster, jobadder_job_id, work_type, workplace_text, salary_type, industry, specialty, location_id, hours_text, must_haves, ad_option, start_date, hire_sites(name, address)';
const VACANCY_COLUMNS_FALLBACK = 'id, title, positions, status, created_at, pay_text, roster, jobadder_job_id, work_type, salary_type, industry, specialty, location_id, hours_text, must_haves, ad_option, start_date, hire_sites(name, address)';

async function demoVacancyRows() {
  const { readPortalState } = await import('./portal-state');
  const saved = (await readPortalState()).demoVacancies ?? [];
  const savedIds = new Set(saved.map((row) => row.id));
  return [...saved, ...DEMO_VACANCIES.filter((row) => !savedIds.has(row.id))];
}

export async function getVacancies(customerId: string, opts: { live?: boolean } = {}) {
  if (hireDemoEnabled()) {
    const rows = await demoVacancyRows();
    return rows.filter((v) => !opts.live || ['searching', 'shortlist', 'interview'].includes(v.status));
  }
  const sb = await createClient();
  const run = (columns: string) => {
    let q = sb.from('vacancies').select(columns).eq('customer_id', customerId).order('created_at', { ascending: false });
    if (opts.live) q = q.in('status', ['searching', 'shortlist', 'interview']);
    return q;
  };
  let { data, error } = await run(VACANCY_COLUMNS);
  if (error && /position_title|region|pay_hourly/i.test(error.message)) ({ data, error } = await run(VACANCY_COLUMNS_JOBS));
  if (error && /key_skills|qualifications|duties|duration/i.test(error.message)) ({ data, error } = await run(VACANCY_COLUMNS_WORKPLACE));
  if (error && /workplace_text/i.test(error.message)) ({ data, error } = await run(VACANCY_COLUMNS_FALLBACK));
  if (error) throw error;
  return ((data ?? []) as unknown as Array<Vacancy & { hire_sites?: Vacancy['sites'] | Vacancy['sites'][] }>).map((v) => ({ ...v, sites: one(v.hire_sites) }));
}

export async function getVacancy(customerId: string, vacancyId: string) {
  const rows = await getVacancies(customerId);
  return rows.find((row) => row.id === vacancyId) ?? null;
}

export async function getFunnel(vacancyId: string): Promise<Funnel> {
  if (hireDemoEnabled()) return DEMO_FUNNELS[vacancyId] ?? { found: 0, screened: 0, contacted: 0, interested: 0, shortlisted: 0 };
  const sb = await createClient();
  const { data } = await sb.rpc('vacancy_funnel', { v: vacancyId });
  const r = (Array.isArray(data) ? data[0] : data) as Funnel | undefined;
  return { found: Number(r?.found ?? 0), screened: Number(r?.screened ?? 0), contacted: Number(r?.contacted ?? 0), interested: Number(r?.interested ?? 0), shortlisted: Number(r?.shortlisted ?? 0) };
}

export async function getActivity(customerId: string, vacancyId?: string, limit = 8) {
  if (hireDemoEnabled()) {
    const rows = vacancyId ? DEMO_ACTIVITY.filter((a) => a.vacancy_id === vacancyId) : DEMO_OVERVIEW_ACTIVITY;
    return rows.slice(0, limit);
  }
  const sb = await createClient();
  let q = sb.from('activity').select('id, at, text, vacancy_id').eq('customer_id', customerId).order('at', { ascending: false }).limit(limit);
  if (vacancyId) q = q.eq('vacancy_id', vacancyId);
  const { data } = await q;
  return data ?? [];
}

export type ShortlistRow = {
  id: string; stage: string; stars: number | null; headline: string | null; why: string[]; flag: string | null;
  candidate: { id: string; first_name: string; last_initial: string; mobile: string | null; email: string | null; location?: string | null; hasFile?: boolean };
  vacancy: { id: string; title: string; customer_id: string };
  form: { label: string; value: string }[];
  refs: { id: string; referee_label: string; status: string; summary: string | null; file_url?: string | null; file_name?: string | null; completed_at?: string | null }[];
};

export type StageCandidate = {
  id: string;
  stage: string;
  headline: string | null;
  vacancyId: string;
  candidate: CandidateCv;
};

const SHORTLIST_SELECT = 'id, stage, stars, headline, why, flag, shortlisted_at, hire_candidates(id, first_name, last_initial, mobile, email, location), vacancies!inner(id, title, customer_id), form_answers(answers), candidate_references(id, referee_label, status, summary, completed_at)';
const SHORTLIST_SELECT_FILES = 'id, stage, stars, headline, why, flag, shortlisted_at, hire_candidates(id, first_name, last_initial, mobile, email, location), vacancies!inner(id, title, customer_id), form_answers(answers), candidate_references(id, referee_label, status, summary, completed_at, file_url, file_name)';
const SHORTLIST_SELECT_CV = 'id, stage, stars, headline, why, flag, shortlisted_at, hire_candidates(id, first_name, last_initial, mobile, email, location, cv_url, resume_url, cv_path), vacancies!inner(id, title, customer_id), form_answers(answers), candidate_references(id, referee_label, status, summary, completed_at, file_url, file_name)';
const STAGE_SELECT = 'id, stage, headline, candidate_id, hire_candidates(id, first_name, last_initial, location), vacancies!inner(id, title, customer_id)';
const STAGE_SELECT_CV = 'id, stage, headline, candidate_id, hire_candidates(id, first_name, last_initial, location, cv_url, resume_url, cv_path), vacancies!inner(id, title, customer_id)';
const STAGE_LIST = ['shortlisted', 'interested', 'contacted'] as const;

export async function getShortlist(customerId: string, stages = ['shortlisted', 'interview']): Promise<ShortlistRow[]> {
  if (hireDemoEnabled()) return DEMO_SHORTLIST.filter((row) => stages.includes(row.stage));
  const sb = await createClient();
  const query = (columns: string) => sb.from('vacancy_candidates')
    .select(columns)
    .in('stage', stages)
    .eq('vacancies.customer_id', customerId)
    .order('shortlisted_at', { ascending: false });
  let { data, error } = await query(SHORTLIST_SELECT_CV);
  if (error && /cv_url|resume_url|cv_path/i.test(error.message)) ({ data, error } = await query(SHORTLIST_SELECT_FILES));
  if (error && /file_url|file_name/i.test(error.message)) {
    ({ data, error } = await query(SHORTLIST_SELECT));
  }
  if (error) throw error;
  const rows = (data ?? []) as unknown as Array<{
    id: string; stage: string; stars: number | null; headline: string | null; why: string[] | null; flag: string | null;
    hire_candidates: unknown; vacancies: unknown; form_answers: unknown; candidate_references: ShortlistRow['refs'] | null;
  }>;
  return rows.map((r) => {
    const candidate = one(r.hire_candidates as (ShortlistRow['candidate'] & { cv_url?: string | null; resume_url?: string | null; cv_path?: string | null }) | Array<ShortlistRow['candidate'] & { cv_url?: string | null; resume_url?: string | null; cv_path?: string | null }> | null)!;
    return {
      id: r.id, stage: r.stage, stars: r.stars, headline: r.headline, why: r.why ?? [], flag: r.flag,
      candidate: {
        id: candidate.id, first_name: candidate.first_name, last_initial: candidate.last_initial,
        mobile: candidate.mobile, email: candidate.email, location: candidate.location ?? null,
        hasFile: Boolean(candidate.cv_url || candidate.resume_url || candidate.cv_path),
      },
      vacancy: one(r.vacancies as ShortlistRow['vacancy'] | ShortlistRow['vacancy'][] | null)!,
      form: ((one(r.form_answers) as { answers?: { label: string; value: string }[] } | null)?.answers) ?? [],
      refs: (r.candidate_references ?? []) as ShortlistRow['refs'],
    };
  });
}

function stageCandidate(row: {
  id: string; stage: string; headline: string | null; vacancyId: string;
  candidate: { id: string; first_name: string; last_initial: string; location?: string | null; cv_url?: string | null; resume_url?: string | null; cv_path?: string | null };
  role: string;
  form?: { label: string; value: string }[];
}): StageCandidate {
  return {
    id: row.id,
    stage: row.stage,
    headline: row.headline,
    vacancyId: row.vacancyId,
    candidate: {
      id: row.candidate.id,
      first_name: row.candidate.first_name,
      last_initial: row.candidate.last_initial,
      headline: row.headline,
      role: row.role,
      location: row.candidate.location ?? null,
      hasFile: Boolean(row.candidate.cv_url || row.candidate.resume_url || row.candidate.cv_path),
      form: row.form,
    },
  };
}

export async function getStageCandidates(customerId: string, vacancyId: string): Promise<StageCandidate[]> {
  if (hireDemoEnabled()) {
    const shortlisted = DEMO_SHORTLIST
      .filter((row) => row.vacancy.id === vacancyId && row.stage === 'shortlisted')
      .map((row) => stageCandidate({
        id: row.id, stage: row.stage, headline: row.headline, vacancyId,
        candidate: row.candidate, role: row.vacancy.title, form: row.form,
      }));
    return [...shortlisted, ...DEMO_STAGE_CANDIDATES.filter((row) => row.vacancyId === vacancyId)];
  }
  const vacancy = await getVacancy(customerId, vacancyId);
  if (!vacancy) return [];
  const admin = createAdminClient();
  const sb = admin ?? await createClient();
  const query = (columns: string) => sb.from('vacancy_candidates')
    .select(columns)
    .eq('vacancy_id', vacancyId)
    .eq('vacancies.customer_id', customerId)
    .in('stage', [...STAGE_LIST])
    .order('updated_at', { ascending: false });
  let { data, error } = await query(STAGE_SELECT_CV);
  if (error && /cv_url|resume_url|cv_path/i.test(error.message)) ({ data, error } = await query(STAGE_SELECT));
  if (error) throw error;
  const rows = (data ?? []) as unknown as Array<{
    id: string; stage: string; headline: string | null;
    hire_candidates: unknown; vacancies: unknown;
  }>;
  return rows.flatMap((row) => {
    const candidate = one(row.hire_candidates as {
      id: string; first_name: string; last_initial: string; location?: string | null;
      cv_url?: string | null; resume_url?: string | null; cv_path?: string | null;
    } | null);
    if (!candidate) return [];
    return [stageCandidate({
      id: row.id, stage: row.stage, headline: row.headline, vacancyId, candidate, role: vacancy.title,
    })];
  });
}

export type InterviewRow = {
  id: string; starts_at: string; ends_at: string; mode: 'teams' | 'phone'; status: string; decision: string | null;
  vacancy_candidate_id: string; candidate: { first_name: string; last_initial: string }; role: string;
  timezone?: string | null;
};

export async function getInterviews(customerId: string): Promise<InterviewRow[]> {
  if (hireDemoEnabled()) return DEMO_INTERVIEWS;
  const sb = await createClient();
  const columns = 'id, starts_at, ends_at, mode, status, decision, vacancy_candidate_id, timezone, vacancy_candidates(hire_candidates(first_name, last_initial), vacancies(title))';
  const fallback = 'id, starts_at, ends_at, mode, status, decision, vacancy_candidate_id, vacancy_candidates(hire_candidates(first_name, last_initial), vacancies(title))';
  const query = (select: string) => sb.from('interviews').select(select).eq('customer_id', customerId).neq('status', 'cancelled').order('starts_at');
  let { data, error } = await query(columns);
  if (error && /timezone/i.test(error.message)) ({ data, error } = await query(fallback));
  if (error) throw error;
  const rows = (data ?? []) as unknown as Array<{
    id: string; starts_at: string; ends_at: string; mode: 'teams' | 'phone'; status: string; decision: string | null;
    vacancy_candidate_id: string; timezone?: string | null; vacancy_candidates: unknown;
  }>;
  return rows.map((i) => {
    const vc = one(i.vacancy_candidates) as { hire_candidates: unknown; vacancies: unknown } | null;
    return {
      id: i.id, starts_at: i.starts_at, ends_at: i.ends_at, mode: i.mode, status: i.status, decision: i.decision,
      vacancy_candidate_id: i.vacancy_candidate_id, timezone: i.timezone ?? null,
      candidate: one(vc?.hire_candidates as { first_name: string; last_initial: string }) ?? { first_name: '', last_initial: '' },
      role: (one(vc?.vacancies as { title: string }) ?? { title: '' }).title,
    };
  });
}

export type OnboardPerson = {
  id: string;
  hired_at: string;
  start_date: string | null;
  items_done: number;
  items_total: number;
  candidate: { first_name: string; last_initial: string; mobile: string | null; email: string | null };
  role: string;
  site: string;
  source: 'hire' | 'standalone';
  work_type?: string | null;
  roster?: string | null;
};

export async function getHired(customerId: string) {
  const people = await getOnboardPeople(customerId);
  return people.filter((person) => person.source === 'hire');
}

export async function getOnboardPeople(customerId: string): Promise<OnboardPerson[]> {
  if (hireDemoEnabled()) {
    const { cookies } = await import('next/headers');
    const raw = (await cookies()).get('cobba_onboard_demo')?.value;
    let extra: OnboardPerson[] = [];
    if (raw) {
      try { extra = JSON.parse(raw) as OnboardPerson[]; } catch { extra = []; }
    }
    return [...extra, ...DEMO_HIRED];
  }
  const sb = await createClient();
  const { data, error } = await sb.from('onboard_handoffs')
    .select('vacancy_candidate_id, hired_at, start_date, items_done, items_total, vacancy_candidates(hire_candidates(first_name, last_initial, mobile, email), vacancies(title, specialty, hire_sites(name)))')
    .eq('customer_id', customerId)
    .order('hired_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((h) => {
    const vc = one(h.vacancy_candidates) as { hire_candidates: unknown; vacancies: unknown } | null;
    const vac = one(vc?.vacancies as { title: string; specialty: string | null; hire_sites: unknown }) ?? { title: '', specialty: null, hire_sites: null };
    const candidate = one(vc?.hire_candidates as { first_name: string; last_initial: string; mobile: string | null; email: string | null }) ?? { first_name: '', last_initial: '', mobile: null, email: null };
    return {
      id: h.vacancy_candidate_id,
      hired_at: h.hired_at,
      start_date: h.start_date,
      items_done: h.items_done,
      items_total: h.items_total,
      candidate,
      role: vac.title || 'New hire',
      site: (one(vac.hire_sites as { name: string }) ?? { name: '' }).name,
      source: vac.specialty === 'standalone-onboard' ? 'standalone' as const : 'hire' as const,
    };
  });
}

export async function getOnboardFeed(customerId: string, personId?: string) {
  if (hireDemoEnabled()) {
    const rows = personId ? DEMO_ONBOARD_FEED.filter((row) => row.person === personId) : DEMO_ONBOARD_FEED;
    return rows;
  }
  const rows = await getActivity(customerId, undefined, 8);
  return rows.map((row) => ({ id: String(row.id), at: row.at, person: personId ?? '', text: row.text }));
}

export async function getOnboardToday(customerId: string) {
  if (hireDemoEnabled()) return DEMO_ONBOARD_TODAY;
  const people = await getOnboardPeople(customerId);
  return {
    reminders: people.filter((person) => person.items_done < person.items_total).length,
    medicals: people.filter((person) => person.items_done >= 14 && person.items_done < 27).length,
    signatures: people.filter((person) => person.items_done >= 10).length,
    packs: people.filter((person) => person.items_done >= 27).length,
  };
}

export async function getSites(customerId: string) {
  if (hireDemoEnabled()) return DEMO_SITES;
  const sb = await createClient();
  const { data } = await sb.from('hire_sites').select('id, name, address').eq('customer_id', customerId).order('name');
  return data ?? [];
}

export type { BillingReceipt, HireCustomer };

export async function getCustomer(customerId: string) {
  if (hireDemoEnabled()) {
    const { readDemoBrand } = await import('./demo-brand');
    const brand = await readDemoBrand(customerId);
    return { ...DEMO_CUSTOMER, ...brand } as HireCustomer;
  }
  const sb = await createClient();
  const { data } = await sb.from('customers').select('*').eq('id', customerId).single();
  return data as HireCustomer | null;
}

export async function getReceipts(customerId: string): Promise<BillingReceipt[]> {
  if (hireDemoEnabled()) return DEMO_RECEIPTS;
  const sb = await createClient();
  const { data } = await sb.from('billing_receipts')
    .select('id, receipt_number, description, subtotal_cents, gst_cents, total_cents, currency, paid_at, emailed_to, emailed_at, stripe_hosted_invoice_url, stripe_invoice_pdf')
    .eq('customer_id', customerId)
    .order('paid_at', { ascending: false })
    .limit(8);
  return (data ?? []) as BillingReceipt[];
}
