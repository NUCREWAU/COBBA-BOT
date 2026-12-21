import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { hireDemoEnabled } from './demo-flag';
import { DEMO_ACTIVITY, DEMO_CUSTOMER, DEMO_FUNNELS, DEMO_HIRED, DEMO_INTERVIEWS, DEMO_ONBOARD_FEED, DEMO_ONBOARD_TODAY, DEMO_OVERVIEW_ACTIVITY, DEMO_RECEIPTS, DEMO_SHORTLIST, DEMO_SITES, DEMO_VACANCIES } from './demo';
import type { BillingReceipt, HireCustomer } from './customer';

export const VACANCY_STEPS = ['Lodged', 'Team check', 'Searching', 'Shortlist', 'Interview', 'Hired'] as const;
const STATUS_INDEX: Record<string, number> = { lodged: 0, team_check: 1, searching: 2, shortlist: 3, interview: 4, hired: 5, closed: 5 };
export const stepIndex = (status: string) => STATUS_INDEX[status] ?? 0;

export type Vacancy = {
  id: string; title: string; positions: number; status: string; created_at: string; pay_text: string; roster: string | null;
  jobadder_job_id: string | null; sites: { name: string } | null;
};
export type Funnel = { found: number; screened: number; contacted: number; interested: number; shortlisted: number };

function one<T>(x: T | T[] | null | undefined): T | null {
  return Array.isArray(x) ? (x[0] ?? null) : (x ?? null);
}

export async function getVacancies(customerId: string, opts: { live?: boolean } = {}) {
  if (hireDemoEnabled()) {
    const rows = DEMO_VACANCIES.filter((v) => !opts.live || ['searching', 'shortlist', 'interview'].includes(v.status));
    return rows;
  }
  const sb = await createClient();
  let q = sb.from('vacancies')
    .select('id, title, positions, status, created_at, pay_text, roster, jobadder_job_id, hire_sites(name)')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false });
  if (opts.live) q = q.in('status', ['searching', 'shortlist', 'interview']);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map((v) => ({ ...v, sites: one(v.hire_sites) })) as Vacancy[];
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
  candidate: { id: string; first_name: string; last_initial: string; mobile: string | null; email: string | null };
  vacancy: { id: string; title: string; customer_id: string };
  form: { label: string; value: string }[];
  refs: { id: string; referee_label: string; status: string; summary: string | null }[];
};

export async function getShortlist(customerId: string, stages = ['shortlisted', 'interview']): Promise<ShortlistRow[]> {
  if (hireDemoEnabled()) return DEMO_SHORTLIST.filter((row) => stages.includes(row.stage));
  const sb = await createClient();
  const { data, error } = await sb.from('vacancy_candidates')
    .select('id, stage, stars, headline, why, flag, shortlisted_at, hire_candidates(id, first_name, last_initial, mobile, email), vacancies!inner(id, title, customer_id), form_answers(answers), candidate_references(id, referee_label, status, summary)')
    .in('stage', stages)
    .eq('vacancies.customer_id', customerId)
    .order('shortlisted_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id, stage: r.stage, stars: r.stars, headline: r.headline, why: r.why ?? [], flag: r.flag,
    candidate: one(r.hire_candidates)!, vacancy: one(r.vacancies)!,
    form: ((one(r.form_answers) as { answers?: { label: string; value: string }[] } | null)?.answers) ?? [],
    refs: (r.candidate_references ?? []) as ShortlistRow['refs'],
  }));
}

export type InterviewRow = {
  id: string; starts_at: string; ends_at: string; mode: 'teams' | 'phone'; status: string; decision: string | null;
  vacancy_candidate_id: string; candidate: { first_name: string; last_initial: string }; role: string;
};

export async function getInterviews(customerId: string): Promise<InterviewRow[]> {
  if (hireDemoEnabled()) return DEMO_INTERVIEWS;
  const sb = await createClient();
  const { data, error } = await sb.from('interviews')
    .select('id, starts_at, ends_at, mode, status, decision, vacancy_candidate_id, vacancy_candidates(hire_candidates(first_name, last_initial), vacancies(title))')
    .eq('customer_id', customerId)
    .neq('status', 'cancelled')
    .order('starts_at');
  if (error) throw error;
  return (data ?? []).map((i) => {
    const vc = one(i.vacancy_candidates) as { hire_candidates: unknown; vacancies: unknown } | null;
    return {
      id: i.id, starts_at: i.starts_at, ends_at: i.ends_at, mode: i.mode, status: i.status, decision: i.decision,
      vacancy_candidate_id: i.vacancy_candidate_id,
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
  if (hireDemoEnabled()) return DEMO_CUSTOMER as HireCustomer;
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
