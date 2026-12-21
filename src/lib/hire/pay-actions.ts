'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCustomer, getOnboardPeople } from './data';
import { candidateName } from './format';
import { isNucrewAdmin } from './nucrew';
import { sendPayrollAlert } from './pay-mail';
import { paySetupComplete, readPortalState, writePortalState, type PayChecklistKey } from './portal-state';
import { requireMember } from './session';

const SetupSchema = z.object({
  approver1Name: z.string().trim().min(1, 'Add Timesheet Approver 1 name').max(80),
  approver1Email: z.string().trim().email('Use the Timesheet Approver 1 email').max(200),
  approver1Mobile: z.string().trim().min(8, 'Add Timesheet Approver 1 mobile').max(40),
  approver2Name: z.string().trim().min(1, 'Add Timesheet Approver 2 name').max(80),
  approver2Email: z.string().trim().email('Use the Timesheet Approver 2 email').max(200),
  approver2Mobile: z.string().trim().min(8, 'Add Timesheet Approver 2 mobile').max(40),
  billingEmail: z.string().trim().email('Use the Billing & Accounts email').max(200),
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
    approver1: { name: parsed.data.approver1Name, email: parsed.data.approver1Email, mobile: parsed.data.approver1Mobile },
    approver2: { name: parsed.data.approver2Name, email: parsed.data.approver2Email, mobile: parsed.data.approver2Mobile },
    billingEmail: parsed.data.billingEmail,
    confirmedAt: new Date().toISOString(),
  };
  await writePortalState(state);
  refreshPay();
  return { ok: true };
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
  offer.timesheetApprover = state.paySetup.approver1 ?? undefined;
  offer.accounts = {
    name: 'Billing & Accounts',
    email: state.paySetup.billingEmail,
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
      checklist: { jobadder: false, letter: false, contract: false, whs: false, atd: false, astute: false },
      payrollReady: false,
      super12Active: false,
    });
  }
  await writePortalState(state);
  const customer = await getCustomer(me.customerId);
  try {
    await sendPayrollAlert(`Quote approved · ${offer.name}`, [
      `${offer.name} is Quote Approved — Sent to Payroll.`,
      `${customer?.name || 'Client'} · ${offer.role} · ${offer.site} · start ${parsed.data.startDate}`,
      `${offer.rate} · ${offer.roster}`,
    ]);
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
  if (!worker || key !== 'jobadder') throw new Error('That payroll item was not found.');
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
