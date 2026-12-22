'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCustomer, getOnboardPeople } from './data';
import { candidateName } from './format';
import { requireNucrewTeam } from './team-gate';
import { sendPayrollAlert } from './pay-mail';
import { PO_FREQUENCIES, type RateStructure } from './payroll-costs';
import { payrollQuoteSummary } from './pay-quote-summary';
import { loadOnboard, readPortalState, writePortalState, type PayChecklistKey } from './portal-state';
import { requireMember } from './session';
import { cleanSupervisor, supervisorFilled } from './supervisors';
import { hireDemoEnabled } from './demo-flag';
import { isAccountApproved } from './setup';
import { chargeLabel, clientCharge, isPayQuoteState, money } from '@/lib/pay/oncosts';
import { assessAward, awardByCode } from '@/lib/pay/modern-awards';
import { sendApprovedOfferDocuments } from './pay-pack-actions';
import { nucrewTeamActor } from './team-gate';

const QuoteSchema = z.object({
  workerId: z.string().trim().min(1, 'Pick a worker who is Ready to start'),
  workerName: z.string().trim().min(2, 'Pick a worker who is Ready to start').max(80),
  role: z.string().trim().min(2, 'Pick a worker who is Ready to start').max(80),
  site: z.string().trim().min(2, 'Add the site').max(80),
  startDate: z.string().trim().regex(/^\d{2}\/\d{2}\/\d{4}$/, 'Use DD/MM/YYYY for the start date'),
  state: z.string().trim(),
  rateStructure: z.enum(['casual-flat', 'penalty']),
  hourlyRate: z.coerce.number().positive('Add the hourly pay rate'),
  supervisor1Name: z.string().trim().min(2, 'Add Supervisor 1 full name').max(80),
  supervisor1Position: z.string().trim().min(2, 'Add Supervisor 1 position').max(80),
  supervisor1Mobile: z.string().trim().min(8, 'Add Supervisor 1 mobile').max(40),
  supervisor1Email: z.string().trim().email('Use the Supervisor 1 email').max(200),
  supervisor2Name: z.string().trim().min(2, 'Add Supervisor 2 full name').max(80),
  supervisor2Position: z.string().trim().min(2, 'Add Supervisor 2 position').max(80),
  supervisor2Mobile: z.string().trim().min(8, 'Add Supervisor 2 mobile').max(40),
  supervisor2Email: z.string().trim().email('Use the Supervisor 2 email').max(200),
  accountsName: z.string().trim().min(2, 'Add the accounts contact name').max(80),
  accountsEmail: z.string().trim().email('Use the accounts email').max(200),
  accountsPhone: z.string().trim().min(8, 'Add the accounts phone').max(40),
  poRequired: z.enum(['yes', 'no']),
  poFrequency: z.string().trim().max(40).optional(),
  poNumber: z.string().trim().max(40).optional(),
  agreeTerms: z.string().optional(),
  awardCode: z.string().trim().min(1, 'Choose the Modern Award'),
  awardClassificationId: z.string().trim().min(1, 'Choose the award classification'),
});

const ApproveSchema = z.object({
  offerId: z.string().min(1),
  startDate: z.string().trim().regex(/^\d{2}\/\d{2}\/\d{4}$/, 'Use DD/MM/YYYY for the start date'),
  agreeCharge: z.string().optional(),
});

function refreshPay() {
  revalidatePath('/portal/pay', 'layout');
}

function isoDate(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return null;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

export type PayFormState = { error?: string; ok?: boolean };

async function accountApproved(customerId: string) {
  if (hireDemoEnabled()) return true;
  const customer = await getCustomer(customerId);
  return Boolean(customer && isAccountApproved(customer));
}

export async function submitQuote(_prev: PayFormState, form: FormData): Promise<PayFormState> {
  const me = await requireMember();
  if (me.role === 'viewer') return { error: 'You need manager access to submit a Cobba Pay offer.' };
  const parsed = QuoteSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check the offer details.' };
  if (parsed.data.agreeTerms !== 'yes') return { error: 'Tick I agree to these terms before submitting the offer.' };
  const start = isoDate(parsed.data.startDate);
  if (!start) return { error: 'Use DD/MM/YYYY for the start date.' };
  if (!isPayQuoteState(parsed.data.state)) return { error: 'Cobba Pay quotes are available for WA and QLD. Other states are coming soon.' };
  if (!awardByCode(parsed.data.awardCode)) return { error: 'Choose a Modern Award from the list.' };
  if (!(await accountApproved(me.customerId))) return { error: 'Customer set-up must be approved before this offer can move to Pending.' };
  const poRequired = parsed.data.poRequired === 'yes';
  const poFrequency = parsed.data.poFrequency ?? '';
  if (poRequired && !PO_FREQUENCIES.includes(poFrequency as (typeof PO_FREQUENCIES)[number])) {
    return { error: 'Choose the PO frequency.' };
  }
  const supervisor1 = cleanSupervisor({
    name: parsed.data.supervisor1Name,
    position: parsed.data.supervisor1Position,
    mobile: parsed.data.supervisor1Mobile,
    email: parsed.data.supervisor1Email,
  });
  const supervisor2 = cleanSupervisor({
    name: parsed.data.supervisor2Name,
    position: parsed.data.supervisor2Position,
    mobile: parsed.data.supervisor2Mobile,
    email: parsed.data.supervisor2Email,
  });
  if (!supervisorFilled(supervisor1) || !supervisorFilled(supervisor2)) return { error: 'Add both supervisors.' };
  const loaded = await loadOnboard(me.customerId);
  const worker = loaded.mobilising.find((person) => person.id === parsed.data.workerId && person.ready);
  if (!worker) return { error: 'Pick a worker who is Ready to start in Cobba Onboard.' };
  const award = assessAward({
    role: worker.role,
    payRate: parsed.data.hourlyRate,
    rateStructure: parsed.data.rateStructure,
    code: parsed.data.awardCode,
    classificationId: parsed.data.awardClassificationId,
  });
  if (award.status === 'below') {
    return { error: `Pay rate is ${money(award.shortfall)}/hr below the ${award.code} minimum of ${money(award.minimum)}/hr. Raise the hourly rate before sending to Pending.` };
  }
  const charge = clientCharge({ base: parsed.data.hourlyRate, state: parsed.data.state });
  const state = await readPortalState();
  state.offers.unshift({
    id: `offer-${crypto.randomUUID()}`,
    workerId: worker.id,
    name: `${worker.candidate.first_name} ${worker.candidate.last_initial}.`,
    role: worker.role,
    site: worker.site || parsed.data.site,
    startDate: start,
    rate: chargeLabel(charge),
    roster: worker.roster || '',
    email: worker.candidate.email,
    mobile: worker.candidate.mobile,
    status: 'awaiting',
    timesheetApprover: { name: supervisor1.name, position: supervisor1.position, email: supervisor1.email, mobile: supervisor1.mobile },
    accounts: { name: parsed.data.accountsName, email: parsed.data.accountsEmail, phone: parsed.data.accountsPhone, notes: 'Offer submitted' },
    quote: {
      state: parsed.data.state,
      awardId: award.code,
      awardClassificationId: award.classificationId,
      awardLabel: `${award.title} · ${award.classification}`,
      awardCheck: award,
      rateStructure: parsed.data.rateStructure as RateStructure,
      hourlyRate: parsed.data.hourlyRate,
      hours: { ordinary: 0, overtime: 0, saturday: 0, sunday: 0, publicHoliday: 0 },
      wages: 0,
      superannuation: charge.lines.find((line) => line.key === 'super')?.amount ?? 0,
      payrollTax: charge.lines.find((line) => line.key === 'payrollTax')?.amount ?? 0,
      workersComp: charge.lines.find((line) => line.key === 'workersComp')?.amount ?? 0,
      weeklyTotal: 0,
      charge,
      rateSnapshot: charge.snapshot,
      supervisor1,
      supervisor2,
      accountsName: parsed.data.accountsName,
      accountsEmail: parsed.data.accountsEmail,
      accountsPhone: parsed.data.accountsPhone,
      poRequired,
      poFrequency: poRequired ? poFrequency : '',
      poNumber: parsed.data.poNumber ?? '',
      termsAcceptedAt: new Date().toISOString(),
    },
  });
  await writePortalState(state);
  refreshPay();
  const staff = Boolean(await nucrewTeamActor());
  redirect(staff ? '/portal/pay/offers?submitted=1' : '/portal/pay?submitted=1');
}

export async function overrideOfferAward(form: FormData) {
  await requireNucrewTeam();
  const offerId = String(form.get('offerId') ?? '');
  const match = String(form.get('match') ?? '');
  const [code, classificationId] = match.split('|');
  const state = await readPortalState();
  const offer = state.offers.find((row) => row.id === offerId);
  if (!offer?.quote) throw new Error('That offer was not found.');
  const award = assessAward({
    role: offer.role,
    payRate: offer.quote.hourlyRate,
    rateStructure: offer.quote.rateStructure,
    code,
    classificationId,
    overridden: true,
    signedOff: form.get('signOff') === 'yes' && form.get('intent') !== 'save',
  });
  offer.quote.awardCheck = award;
  offer.quote.awardId = award.code;
  offer.quote.awardLabel = `${award.title} · ${award.classification}`;
  await writePortalState(state);
  refreshPay();
}

export async function approveOffer(_prev: PayFormState, form: FormData): Promise<PayFormState> {
  const actor = await nucrewTeamActor();
  if (!actor) return { error: 'The COBBA team approves pending offers.' };
  const me = await requireMember();
  if (me.role === 'viewer') return { error: 'You need manager access to approve an offer.' };
  const parsed = ApproveSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check the start date.' };
  if (parsed.data.agreeCharge !== 'yes') return { error: 'Tick to approve the all-inclusive charge rate per hour + GST.' };
  const start = isoDate(parsed.data.startDate);
  if (!start) return { error: 'Use DD/MM/YYYY for the start date.' };
  if (!(await accountApproved(me.customerId))) return { error: 'Customer set-up must be approved before accepting an offer.' };
  const state = await readPortalState();
  const offer = state.offers.find((row) => row.id === parsed.data.offerId);
  if (!offer) return { error: 'That offer was not found.' };
  offer.status = 'approved';
  offer.startDate = start;
  offer.timesheetApprover = offer.quote?.supervisor1
    ? { name: offer.quote.supervisor1.name, position: offer.quote.supervisor1.position, email: offer.quote.supervisor1.email, mobile: offer.quote.supervisor1.mobile }
    : undefined;
  offer.accounts = {
    name: offer.quote?.accountsName || 'Billing & Accounts',
    email: offer.quote?.accountsEmail || '',
    phone: offer.quote?.accountsPhone,
    notes: 'Offer accepted and sent to payroll',
  };
  const people = await getOnboardPeople(me.customerId);
  const person = people.find((row) => row.id === offer.workerId || candidateName(row.candidate) === offer.name);
  const workerId = offer.workerId ?? offer.id;
  const legalName = (offer.workerId && state.workers[offer.workerId]?.legalName) || offer.name;
  if (!state.payWorkers.some((row) => row.id === workerId || row.name === offer.name)) {
    state.payWorkers.unshift({
      id: workerId,
      name: legalName,
      role: offer.role,
      site: offer.site,
      startDate: start,
      email: offer.email || person?.candidate.email || null,
      mobile: offer.mobile || person?.candidate.mobile || null,
      rate: offer.rate,
      roster: offer.roster,
      awardLabel: offer.quote?.awardLabel,
      checklist: { placement: false, letter: false, contract: false, whs: false, atd: false, astute: false },
      payrollReady: false,
      super12Active: false,
    });
  } else {
    const existing = state.payWorkers.find((row) => row.id === workerId || row.name === offer.name);
    if (existing) {
      existing.startDate = start;
      existing.rate = offer.rate;
      existing.awardLabel = offer.quote?.awardLabel;
      existing.email = existing.email || offer.email || person?.candidate.email || null;
      existing.mobile = existing.mobile || offer.mobile || person?.candidate.mobile || null;
    }
  }
  await writePortalState(state);
  const customer = await getCustomer(me.customerId);
  try {
    await sendPayrollAlert(`Offer accepted · ${offer.name}`, payrollQuoteSummary(offer, customer?.name || 'Client', parsed.data.startDate));
  } catch {
    // The offer stays accepted if the payroll ping cannot be sent in local review.
  }
  try {
    await sendApprovedOfferDocuments(me.customerId, workerId);
  } catch {
    // Approval still moves the worker to Payroll ready if the e-sign invite cannot be sent.
  }
  refreshPay();
  redirect('/portal/pay/workers?approved=1');
}

export async function togglePayStep(form: FormData) {
  await requireNucrewTeam();
  const workerId = String(form.get('workerId') ?? '');
  const key = String(form.get('key') ?? '') as PayChecklistKey;
  const state = await readPortalState();
  const worker = state.payWorkers.find((row) => row.id === workerId);
  if (!worker || key !== 'placement') throw new Error('That payroll item was not found.');
  worker.checklist[key] = !worker.checklist[key];
  await writePortalState(state);
  refreshPay();
}

export async function setAstuteGate(form: FormData) {
  await requireNucrewTeam();
  const workerId = String(form.get('workerId') ?? '');
  const gate = String(form.get('gate') ?? '');
  const state = await readPortalState();
  const worker = state.payWorkers.find((row) => row.id === workerId);
  if (!worker || (gate !== 'payrollReady' && gate !== 'super12Active')) throw new Error('That payroll gate was not found.');
  worker[gate] = !worker[gate];
  worker.checklist.astute = worker.payrollReady && worker.super12Active;
  await writePortalState(state);
  refreshPay();
}
