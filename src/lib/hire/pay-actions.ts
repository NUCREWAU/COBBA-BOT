'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCustomer, getOnboardPeople } from './data';
import { candidateName } from './format';
import { isNucrewAdmin } from './nucrew';
import { sendPayrollAlert } from './pay-mail';
import { AU_STATES, PO_FREQUENCIES, audHour, awardByName, calculateQuote, cleanAwardName, hourlyRateBreakdown, isAuState, type RateStructure } from './payroll-costs';
import { payrollQuoteSummary } from './pay-quote-summary';
import { paySetupComplete, readPortalState, writePortalState, type PayChecklistKey } from './portal-state';
import { requireMember } from './session';
import { cleanSupervisor, supervisorFilled } from './supervisors';

const SetupSchema = z.object({
  approver1Name: z.string().trim().min(1, 'Add Timesheet Approver 1 name').max(80),
  approver1Position: z.string().trim().min(1, 'Add Timesheet Approver 1 position').max(80),
  approver1Email: z.string().trim().email('Use the Timesheet Approver 1 email').max(200),
  approver1Mobile: z.string().trim().min(8, 'Add Timesheet Approver 1 mobile').max(40),
  approver2Name: z.string().trim().min(1, 'Add Timesheet Approver 2 name').max(80),
  approver2Position: z.string().trim().min(1, 'Add Timesheet Approver 2 position').max(80),
  approver2Email: z.string().trim().email('Use the Timesheet Approver 2 email').max(200),
  approver2Mobile: z.string().trim().min(8, 'Add Timesheet Approver 2 mobile').max(40),
  billingEmail: z.string().trim().email('Use the Billing & Accounts email').max(200),
});

const QuoteSchema = z.object({
  workerName: z.string().trim().min(2, 'Add the worker name').max(80),
  role: z.string().trim().min(2, 'Add the role').max(80),
  site: z.string().trim().min(2, 'Add the site').max(80),
  startDate: z.string().trim().regex(/^\d{2}\/\d{2}\/\d{4}$/, 'Use DD/MM/YYYY for the start date'),
  state: z.enum(AU_STATES),
  awardLabel: z.string().trim().min(2, 'Enter the Modern Award name').max(160),
  rateStructure: z.enum(['casual-flat', 'penalty']),
  hourlyRate: z.coerce.number().positive('Add the hourly pay rate'),
  ordinaryHours: z.coerce.number().min(0).max(168),
  overtimeHours: z.coerce.number().min(0).max(168),
  saturdayHours: z.coerce.number().min(0).max(168),
  sundayHours: z.coerce.number().min(0).max(168),
  publicHolidayHours: z.coerce.number().min(0).max(168),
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
});

const ApproveSchema = z.object({
  offerId: z.string().min(1),
  startDate: z.string().trim().regex(/^\d{2}\/\d{2}\/\d{4}$/, 'Use DD/MM/YYYY for the start date'),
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

export async function savePaySetup(_prev: PayFormState, form: FormData): Promise<PayFormState> {
  const me = await requireMember();
  if (me.role === 'viewer') return { error: 'You need manager access to confirm Cobba Pay billing.' };
  const parsed = SetupSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check the company and billing details.' };
  const state = await readPortalState();
  state.paySetup = {
    approver1: { name: parsed.data.approver1Name, position: parsed.data.approver1Position, email: parsed.data.approver1Email, mobile: parsed.data.approver1Mobile },
    approver2: { name: parsed.data.approver2Name, position: parsed.data.approver2Position, email: parsed.data.approver2Email, mobile: parsed.data.approver2Mobile },
    billingEmail: parsed.data.billingEmail,
    confirmedAt: new Date().toISOString(),
  };
  await writePortalState(state);
  refreshPay();
  return { ok: true };
}

export async function submitQuote(_prev: PayFormState, form: FormData): Promise<PayFormState> {
  const me = await requireMember();
  if (me.role === 'viewer') return { error: 'You need manager access to submit a Cobba Pay quote.' };
  const parsed = QuoteSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check the quote details.' };
  if (parsed.data.agreeTerms !== 'yes') return { error: 'Tick I agree to these terms before submitting the quote.' };
  const start = isoDate(parsed.data.startDate);
  if (!start) return { error: 'Use DD/MM/YYYY for the start date.' };
  if (!isAuState(parsed.data.state)) return { error: 'Choose an Australian state.' };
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
  const hours = {
    ordinary: parsed.data.ordinaryHours,
    overtime: parsed.data.rateStructure === 'penalty' ? parsed.data.overtimeHours : 0,
    saturday: parsed.data.rateStructure === 'penalty' ? parsed.data.saturdayHours : 0,
    sunday: parsed.data.rateStructure === 'penalty' ? parsed.data.sundayHours : 0,
    publicHoliday: parsed.data.rateStructure === 'penalty' ? parsed.data.publicHolidayHours : 0,
  };
  if (hours.ordinary + hours.overtime + hours.saturday + hours.sunday + hours.publicHoliday <= 0) {
    return { error: 'Add the hours for this quote.' };
  }
  const awardName = cleanAwardName(parsed.data.awardLabel);
  if (awardName.length < 2) return { error: 'Enter the Modern Award name.' };
  const award = awardByName(awardName);
  const calc = calculateQuote({
    state: parsed.data.state,
    awardName,
    rateStructure: parsed.data.rateStructure as RateStructure,
    hourlyRate: parsed.data.hourlyRate,
    hours,
  });
  const state = await readPortalState();
  if (!paySetupComplete(state.paySetup)) return { error: 'Confirm company and billing details before submitting a quote.' };
  const hourly = hourlyRateBreakdown(parsed.data.hourlyRate, parsed.data.state);
  const rateLabel = parsed.data.rateStructure === 'casual-flat'
    ? `${audHour(hourly.exGst)} + GST all-inclusive · casual flat`
    : `${audHour(hourly.exGst)} + GST all-inclusive · penalty rates`;
  state.offers.unshift({
    id: `offer-${crypto.randomUUID()}`,
    workerId: null,
    name: parsed.data.workerName,
    role: parsed.data.role,
    site: parsed.data.site,
    startDate: start,
    rate: rateLabel,
    roster: `${calc.hours} hours / week`,
    email: null,
    mobile: null,
    status: 'awaiting',
    timesheetApprover: { name: supervisor1.name, position: supervisor1.position, email: supervisor1.email, mobile: supervisor1.mobile },
    accounts: { name: parsed.data.accountsName, email: parsed.data.accountsEmail, phone: parsed.data.accountsPhone, notes: 'Quote submitted' },
    quote: {
      state: parsed.data.state,
      awardId: award.id,
      awardLabel: awardName,
      rateStructure: parsed.data.rateStructure,
      hourlyRate: parsed.data.hourlyRate,
      hourly,
      hours,
      wages: calc.wages,
      superannuation: calc.superannuation,
      payrollTax: calc.payrollTax,
      workersComp: calc.workersComp,
      weeklyTotal: calc.weeklyTotal,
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
  redirect('/portal/pay/offers?submitted=1');
}

export async function approveOffer(_prev: PayFormState, form: FormData): Promise<PayFormState> {
  const me = await requireMember();
  if (me.role === 'viewer') return { error: 'You need manager access to approve an offer.' };
  const parsed = ApproveSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check the start date.' };
  const start = isoDate(parsed.data.startDate);
  if (!start) return { error: 'Use DD/MM/YYYY for the start date.' };
  const state = await readPortalState();
  if (!paySetupComplete(state.paySetup)) return { error: 'Confirm company and billing details before approving a quote.' };
  const offer = state.offers.find((row) => row.id === parsed.data.offerId);
  if (!offer) return { error: 'That offer was not found.' };
  offer.status = 'approved';
  offer.startDate = start;
  offer.timesheetApprover = offer.quote?.supervisor1
    ? { name: offer.quote.supervisor1.name, position: offer.quote.supervisor1.position, email: offer.quote.supervisor1.email, mobile: offer.quote.supervisor1.mobile }
    : state.paySetup.approver1 ?? undefined;
  offer.accounts = {
    name: offer.quote?.accountsName || 'Billing & Accounts',
    email: offer.quote?.accountsEmail || state.paySetup.billingEmail,
    phone: offer.quote?.accountsPhone,
    notes: 'Quote approved and sent to payroll',
  };
  const people = await getOnboardPeople(me.customerId);
  const person = people.find((row) => row.id === offer.workerId || candidateName(row.candidate) === offer.name);
  if (!state.payWorkers.some((row) => row.name === offer.name)) {
    state.payWorkers.unshift({
      id: offer.workerId ?? offer.id,
      name: offer.name,
      role: offer.role,
      site: offer.site,
      startDate: start,
      email: offer.email || person?.candidate.email || null,
      mobile: offer.mobile || person?.candidate.mobile || null,
      rate: offer.rate,
      roster: offer.roster,
      checklist: { placement: false, letter: false, contract: false, whs: false, atd: false, astute: false },
      payrollReady: false,
      super12Active: false,
    });
  }
  await writePortalState(state);
  const customer = await getCustomer(me.customerId);
  try {
    await sendPayrollAlert(`Quote approved · ${offer.name}`, payrollQuoteSummary(offer, customer?.name || 'Client', parsed.data.startDate));
  } catch {
    // The quote stays approved if the payroll ping cannot be sent in local review.
  }
  refreshPay();
  redirect('/portal/pay/offers?approved=1');
}

export async function togglePayStep(form: FormData) {
  const me = await requireMember();
  if (!isNucrewAdmin(me, String(form.get('nucrew') ?? '') === '1')) throw new Error('Not allowed');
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
  const me = await requireMember();
  if (!isNucrewAdmin(me, String(form.get('nucrew') ?? '') === '1')) throw new Error('Not allowed');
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
