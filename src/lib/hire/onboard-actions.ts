'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createAdmin } from './admin';
import { candidateName, fmtDate } from './format';
import { DEMO_SITES } from './demo';
import { hireDemoEnabled } from './demo-flag';
import type { OnboardPerson } from './data';
import { getCustomer, getOnboardPeople } from './data';
import { isPlanTier, planCapMessage, PLAN_TIERS } from './plans';
import { sendMobePackEmail, MOBE_CC } from './mobe-pack';
import { sendPayrollAlert } from './pay-mail';
import { composeTemplateName, defaultSections, normaliseTemplate, templateItems, type Answer, type OnboardTemplate } from './onboard-catalog';
import { writeRegisterRecord } from './registration-store';
import { buildMobeZip } from './mobe-zip';
import { loadOnboard, readPortalState, writePortalState, type WorkerRecord } from './portal-state';
import { requireMember } from './session';
import { attachPendingCv } from './onboard-cv-store';

export type OnboardState = { ok?: boolean; name?: string; error?: string };

const NewHireSchema = z.object({
  firstName: z.string().trim().min(1, 'Add a first name').max(80),
  surname: z.string().trim().min(1, 'Add a surname').max(80),
  mobile: z.string().trim().min(8, 'Add a mobile for SMS').max(40),
  email: z.string().trim().email('Use an email address').max(200),
  role: z.string().trim().min(2, 'Add the position').max(100),
  workType: z.enum(['permanent', 'casual'], { message: 'Choose Permanent or Casual' }),
  roster: z.string().trim().max(80).optional(),
  siteId: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, 'Pick a workplace'),
  startDate: z.string().trim().regex(/^\d{2}\/\d{2}\/\d{4}$/, 'Use DD/MM/YYYY for the start date'),
  templateId: z.string().trim().min(1, 'Pick a template'),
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
  revalidatePath('/portal/pay', 'layout');
  revalidatePath('/portal/hire/hired');
}

function blankAnswers(template: OnboardTemplate) {
  const answers: Record<string, Answer> = {};
  templateItems(template).forEach((item) => { answers[item.id] = 'no'; });
  return answers;
}

async function customerContacts(customerId: string) {
  const customer = await getCustomer(customerId);
  return {
    client: customer?.name ?? 'Client',
    consultant: customer?.hiring_manager_name || 'Consultant',
    email: customer?.billing_email || customer?.mobilisation_contact_email || '',
    emailName: customer?.name || 'Customer',
  };
}

async function maybeSendMobe(customerId: string, person: OnboardPerson, record: WorkerRecord, template: OnboardTemplate) {
  const items = templateItems(template);
  const ready = items.length > 0 && items.every((item) => record.answers[item.id] === 'yes' || record.answers[item.id] === 'na');
  if (!ready || record.mobeSentAt) return record;
  const contacts = await customerContacts(customerId);
  await buildMobeZip({ customerId, personId: person.id, candidate: person.candidate, template });
  if (contacts.email) {
    try {
      await sendMobePackEmail({
        toName: contacts.emailName,
        toEmail: contacts.email,
        workerName: candidateName(person.candidate),
        role: person.role,
        site: person.site,
        startDate: person.start_date ?? 'To be confirmed',
      });
    } catch (error) {
      if (!hireDemoEnabled()) throw error;
    }
  }
  return {
    ...record,
    mobeSentAt: new Date().toISOString(),
    mobeTo: contacts.email || null,
    mobeCc: MOBE_CC.email,
  };
}

/** Copy a hired Cobba Hire candidate into the Cobba Onboard Add a new hire queue. */
export async function addToOnboard(vacancyCandidateId: string) {
  const me = await requireMember();
  if (me.role === 'viewer') throw new Error('Not allowed');
  if (!hireDemoEnabled()) {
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
        text: `${me.fullName} added a hire to Cobba Onboard. Choose a template and deploy them from Add a new hire.`,
      });
    }
  }
  const state = await readPortalState();
  const contacts = await customerContacts(me.customerId);
  if (!state.workers[vacancyCandidateId]?.deployed) {
    state.workers[vacancyCandidateId] = {
      deployed: false,
      templateId: null,
      answers: {},
      notes: {},
      employment: null,
      mobeSentAt: null,
      mobeTo: null,
      mobeCc: null,
      consultant: contacts.consultant,
      client: contacts.client,
      medicalBooking: null,
    };
    await writePortalState(state);
  }
  refreshOnboard();
  redirect(`/portal/onboard/add?c=${vacancyCandidateId}`);
}

export async function deployHire(form: FormData) {
  const me = await requireMember();
  if (me.role === 'viewer') throw new Error('Not allowed');
  const customer = await getCustomer(me.customerId);
  const tier = isPlanTier(customer?.plan_tier) ? customer.plan_tier : null;
  const mobilisationCap = tier ? PLAN_TIERS[tier].mobilisationCap : null;
  if (tier && mobilisationCap != null) {
    const loadedForCap = await loadOnboard(me.customerId);
    if (loadedForCap.mobilising.length >= mobilisationCap) throw new Error(planCapMessage('mobilisation', tier));
  }
  const personId = String(form.get('personId') ?? '');
  const templateId = String(form.get('templateId') ?? '');
  const loaded = await loadOnboard(me.customerId);
  const person = loaded.queue.find((row) => row.id === personId) ?? loaded.mobilising.find((row) => row.id === personId);
  const template = loaded.templates.find((row) => row.id === templateId);
  if (!person || !template) throw new Error('Pick a template before you deploy.');
  const state = await readPortalState();
  const contacts = await customerContacts(me.customerId);
  const carried = person.source === 'hire' ? Math.min(10, templateItems(template).length) : 0;
  const answers = blankAnswers(template);
  templateItems(template).slice(0, carried).forEach((item) => { answers[item.id] = 'yes'; });
  state.workers[person.id] = {
    deployed: true,
    templateId: template.id,
    answers,
    notes: {},
    employment: null,
    mobeSentAt: null,
    mobeTo: null,
    mobeCc: null,
    consultant: contacts.consultant,
    client: contacts.client,
    medicalBooking: state.workers[person.id]?.medicalBooking ?? null,
    legalName: state.workers[person.id]?.legalName ?? null,
    cvFileName: state.workers[person.id]?.cvFileName ?? null,
  };
  await writePortalState(state);
  await openRegistration(me.customerId, person, template);
  if (!hireDemoEnabled()) {
    const done = Object.values(answers).filter((value) => value === 'yes').length;
    await createAdmin().from('onboard_handoffs').update({ items_done: done, items_total: templateItems(template).length }).eq('vacancy_candidate_id', person.id);
  }
  refreshOnboard();
  redirect(`/portal/onboard/mobilising?c=${person.id}`);
}

async function openRegistration(customerId: string, person: OnboardPerson, template: OnboardTemplate) {
  const token = crypto.randomUUID().replace(/-/g, '');
  await writeRegisterRecord({
    token,
    customerId,
    personId: person.id,
    firstName: person.candidate.first_name || 'there',
    mobile: person.candidate.mobile,
    email: person.candidate.email,
    template: normaliseTemplate(template),
    docs: [],
    issues: [],
    lastChaseAt: null,
    lastChaseText: null,
  });
}

export async function addNewHire(_prev: OnboardState, form: FormData): Promise<OnboardState> {
  const me = await requireMember();
  if (me.role === 'viewer') return { error: 'You need manager access to add a new hire.' };
  const parsed = NewHireSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  const hire = parsed.data;
  const start = isoDate(hire.startDate);
  if (!start) return { error: 'Use DD/MM/YYYY for the start date.' };
  const state = await readPortalState();
  const template = state.templates.find((row) => row.id === hire.templateId);
  if (!template) return { error: 'Pick a template.' };
  const contacts = await customerContacts(me.customerId);

  let personId = '';
  if (hireDemoEnabled()) {
    const site = DEMO_SITES.find((row) => row.id === hire.siteId);
    if (!site) return { error: 'Pick a saved workplace.' };
    const jar = await cookies();
    const raw = jar.get('cobba_onboard_demo')?.value;
    let extra: OnboardPerson[] = [];
    if (raw) {
      try { extra = JSON.parse(raw) as OnboardPerson[]; } catch { extra = []; }
    }
    personId = crypto.randomUUID();
    const person: OnboardPerson = {
      id: personId,
      hired_at: new Date().toISOString(),
      start_date: start,
      items_done: 0,
      items_total: templateItems(template).length,
      candidate: { first_name: hire.firstName, last_initial: hire.surname.slice(0, 1).toUpperCase(), mobile: hire.mobile, email: hire.email },
      role: hire.role,
      site: site.name,
      source: 'standalone',
      work_type: hire.workType,
      roster: hire.roster || null,
    };
    jar.set('cobba_onboard_demo', JSON.stringify([person, ...extra].slice(0, 12)), { path: '/', sameSite: 'lax', httpOnly: true });
  } else {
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
    if (created.error || !created.data) return { error: 'Could not onboard this hire.' };
    const candidate = await db.from('hire_candidates').insert({
      first_name: hire.firstName,
      last_initial: hire.surname.slice(0, 1).toUpperCase(),
      mobile: hire.mobile,
      email: hire.email,
    }).select('id').single();
    if (candidate.error || !candidate.data) return { error: 'Could not save the new hire.' };
    const link = await db.from('vacancy_candidates').insert({
      vacancy_id: created.data.id,
      candidate_id: candidate.data.id,
      stage: 'hired',
    }).select('id').single();
    if (link.error || !link.data) return { error: 'Could not add the new hire to Cobba Onboard.' };
    const handoff = await db.from('onboard_handoffs').insert({
      vacancy_candidate_id: link.data.id,
      customer_id: me.customerId,
      start_date: start,
      items_done: 0,
      items_total: templateItems(template).length,
    });
    if (handoff.error) return { error: 'The new hire was saved, but Cobba could not onboard them.' };
    personId = link.data.id;
    await db.from('activity').insert({
      customer_id: me.customerId,
      vacancy_id: created.data.id,
      text: `${hire.firstName} ${hire.surname.slice(0, 1).toUpperCase()}. deployed to Cobba Onboard as ${hire.role} at ${site.name} on ${template.name}.`,
    });
  }

  const cvUploadId = String(form.get('cvUploadId') ?? '').trim();
  const storedCv = cvUploadId ? await attachPendingCv(me.customerId, cvUploadId, personId) : null;
  state.workers[personId] = {
    deployed: true,
    templateId: template.id,
    answers: blankAnswers(template),
    notes: {},
    employment: null,
    mobeSentAt: null,
    mobeTo: null,
    mobeCc: null,
    consultant: contacts.consultant,
    client: contacts.client,
    medicalBooking: null,
    legalName: `${hire.firstName} ${hire.surname}`.trim(),
    cvFileName: storedCv?.fileName ?? null,
  };
  await writePortalState(state);
  await openRegistration(me.customerId, {
    id: personId,
    hired_at: new Date().toISOString(),
    start_date: start,
    items_done: 0,
    items_total: templateItems(template).length,
    candidate: { first_name: hire.firstName, last_initial: hire.surname.slice(0, 1).toUpperCase(), mobile: hire.mobile, email: hire.email },
    role: hire.role,
    site: '',
    source: 'standalone',
  }, template);
  refreshOnboard();
  redirect(`/portal/onboard/mobilising?c=${personId}`);
}

export async function setChecklistAnswer(form: FormData) {
  const me = await requireMember();
  if (me.role === 'viewer') throw new Error('Not allowed');
  const personId = String(form.get('personId') ?? '');
  const itemId = String(form.get('itemId') ?? '');
  const answer = String(form.get('answer') ?? '') as Answer;
  if (!['yes', 'no', 'na'].includes(answer)) throw new Error('Choose YES, NO or N/A.');
  const people = await getOnboardPeople(me.customerId);
  const person = people.find((row) => row.id === personId);
  const state = await readPortalState();
  const record = state.workers[personId];
  const template = state.templates.find((row) => row.id === record?.templateId);
  if (!person || !record?.deployed || !template || !templateItems(template).some((item) => item.id === itemId)) {
    throw new Error('That checklist item was not found.');
  }
  record.answers[itemId] = answer;
  state.workers[personId] = await maybeSendMobe(me.customerId, person, record, template);
  await writePortalState(state);
  if (!hireDemoEnabled()) {
    const done = templateItems(template).filter((item) => record.answers[item.id] === 'yes' || record.answers[item.id] === 'na').length;
    await createAdmin().from('onboard_handoffs').update({ items_done: done, items_total: templateItems(template).length }).eq('vacancy_candidate_id', personId);
  }
  refreshOnboard();
}

export async function chooseEmployment(form: FormData) {
  const me = await requireMember();
  if (me.role === 'viewer') throw new Error('Not allowed');
  const personId = String(form.get('personId') ?? '');
  const choice = String(form.get('choice') ?? '');
  if (choice !== 'pay' && choice !== 'direct') throw new Error('Choose Cobba Pay or hire directly.');
  const loaded = await loadOnboard(me.customerId);
  const person = loaded.mobilising.find((row) => row.id === personId);
  if (!person?.ready) throw new Error('This worker is not ready to start.');
  const state = await readPortalState();
  const record = state.workers[personId];
  if (!record) throw new Error('That worker was not found.');
  record.employment = choice;
  if (choice === 'pay' && !state.payWorkers.some((row) => row.id === personId)) {
    state.payWorkers.unshift({
      id: personId,
      name: candidateName(person.candidate),
      role: person.role,
      site: person.site,
      startDate: person.start_date,
      email: person.candidate.email,
      mobile: person.candidate.mobile,
      rate: '',
      roster: person.roster ?? '',
      checklist: { placement: false, letter: true, contract: false, whs: false, atd: false, astute: false },
      payrollReady: false,
      super12Active: false,
    });
    try {
      await sendPayrollAlert(`New starter · ${candidateName(person.candidate)}`, [
        `${candidateName(person.candidate)} is a new Cobba Pay starter.`,
        `${person.role} · ${person.site}${person.start_date ? ` · start ${fmtDate(person.start_date, me.timezone)}` : ''}`,
        person.candidate.email ? `Candidate email: ${person.candidate.email}` : 'Candidate email still to be confirmed.',
      ]);
    } catch {
      // The starter stays on the payroll queue if the alert cannot be sent in local review.
    }
  }
  if (choice === 'direct') {
    state.payWorkers = state.payWorkers.filter((row) => row.id !== personId);
  }
  await writePortalState(state);
  refreshOnboard();
  redirect(choice === 'pay' ? '/portal/pay/offer' : `/portal/onboard/mobilising?c=${personId}`);
}

export async function saveTemplateBuilder(templateJson: string) {
  const me = await requireMember();
  if (me.role === 'viewer') return { error: 'You need manager access to edit templates.' };
  let parsed: OnboardTemplate;
  try {
    parsed = JSON.parse(templateJson) as OnboardTemplate;
  } catch {
    return { error: 'The template could not be read.' };
  }
  const client = String(parsed.client ?? '').trim();
  const site = String(parsed.site ?? '').trim();
  const role = String(parsed.role ?? '').trim();
  if (client.length < 2 || site.length < 2 || role.length < 2) return { error: 'Add the client, site and role.' };
  const state = await readPortalState();
  const index = state.templates.findIndex((row) => row.id === parsed.id);
  if (index < 0) return { error: 'That template was not found.' };
  state.templates[index] = normaliseTemplate({
    ...parsed,
    client: client.slice(0, 80),
    site: site.slice(0, 80),
    role: role.slice(0, 80),
    name: composeTemplateName(client, site, role),
    chaseMissingDocs: parsed.chaseMissingDocs !== false,
    documentNaming: String(parsed.documentNaming || '').trim() || undefined,
  });
  await writePortalState(state);
  refreshOnboard();
  return { ok: true, name: state.templates[index].name };
}

export async function saveTemplate(form: FormData) {
  const me = await requireMember();
  if (me.role === 'viewer') throw new Error('Not allowed');
  const id = String(form.get('templateId') ?? '');
  const client = String(form.get('client') ?? '').trim();
  const site = String(form.get('site') ?? '').trim();
  const role = String(form.get('role') ?? '').trim();
  const name = composeTemplateName(client, site, role) || String(form.get('name') ?? '').trim();
  if (name.length < 2) throw new Error('Add the client, site and role.');
  const state = await readPortalState();
  const template = state.templates.find((row) => row.id === id);
  if (!template) throw new Error('That template was not found.');
  template.client = client;
  template.site = site;
  template.role = role;
  template.name = name.slice(0, 160);
  template.sections.forEach((section) => {
    section.items.forEach((item) => {
      const next = String(form.get(`item-${item.id}`) ?? '').trim();
      if (next) item.title = next.slice(0, 160);
    });
  });
  await writePortalState(state);
  refreshOnboard();
  redirect(`/portal/onboard/templates?t=${id}`);
}

export async function createTemplate() {
  const me = await requireMember();
  if (me.role === 'viewer') throw new Error('Not allowed');
  const state = await readPortalState();
  const customer = await getCustomer(me.customerId);
  const id = crypto.randomUUID();
  const client = customer?.name || 'Client';
  state.templates.push(normaliseTemplate({
    id,
    name: composeTemplateName(client, 'Site', 'New role'),
    client,
    site: 'Site',
    role: 'New role',
    sections: defaultSections(),
  }));
  await writePortalState(state);
  refreshOnboard();
  redirect(`/portal/onboard/templates?t=${id}`);
}

export async function duplicateTemplate(form: FormData) {
  const me = await requireMember();
  if (me.role === 'viewer') throw new Error('Not allowed');
  const id = String(form.get('templateId') ?? '');
  const state = await readPortalState();
  const source = state.templates.find((row) => row.id === id);
  if (!source) throw new Error('That template was not found.');
  const copyId = crypto.randomUUID();
  state.templates.push(normaliseTemplate({
    ...source,
    id: copyId,
    role: `${source.role || source.name} copy`.slice(0, 80),
    name: composeTemplateName(source.client || '', source.site || '', `${source.role || source.name} copy`),
    sections: source.sections.map((section) => ({
      ...section,
      items: section.items.map((item) => ({ ...item, id: `${item.id}-${copyId.slice(0, 4)}` })),
    })),
  }));
  await writePortalState(state);
  refreshOnboard();
  redirect(`/portal/onboard/templates?t=${copyId}`);
}

export async function addTemplateItem(form: FormData) {
  const me = await requireMember();
  if (me.role === 'viewer') throw new Error('Not allowed');
  const id = String(form.get('templateId') ?? '');
  const sectionNumber = Number(form.get('section') ?? 0);
  const title = String(form.get('title') ?? '').trim();
  if (!title) throw new Error('Name the item.');
  const state = await readPortalState();
  const template = state.templates.find((row) => row.id === id);
  const section = template?.sections.find((row) => row.n === sectionNumber);
  if (!template || !section) throw new Error('That section was not found.');
  section.items.push({ id: `s${section.n}i${section.items.length + 1}-${crypto.randomUUID().slice(0, 4)}`, title: title.slice(0, 160) });
  await writePortalState(state);
  refreshOnboard();
  redirect(`/portal/onboard/templates?t=${id}`);
}
