'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { readPortalState, writePortalState, type PayChecklistKey } from './portal-state';
import { requireMember } from './session';

const ApproveSchema = z.object({
  offerId: z.string().min(1),
  approverName: z.string().trim().min(1, 'Add the Timesheet Approver name').max(80),
  approverEmail: z.string().trim().email('Use the Timesheet Approver email').max(200),
  approverMobile: z.string().trim().min(8, 'Add the Timesheet Approver mobile').max(40),
  accountsName: z.string().trim().min(1, 'Add the Accounts contact name').max(80),
  accountsEmail: z.string().trim().email('Use the Accounts email').max(200),
  accountsNotes: z.string().trim().max(400).optional(),
});

function refreshPay() {
  revalidatePath('/portal/pay', 'layout');
}

export type PayFormState = { error?: string };

export async function approveOffer(_prev: PayFormState, form: FormData): Promise<PayFormState> {
  const me = await requireMember();
  if (me.role === 'viewer') return { error: 'You need manager access to approve an offer.' };
  const parsed = ApproveSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check the approval details.' };
  const state = await readPortalState();
  const offer = state.offers.find((row) => row.id === parsed.data.offerId);
  if (!offer) return { error: 'That offer was not found.' };
  offer.status = 'approved';
  offer.timesheetApprover = {
    name: parsed.data.approverName,
    email: parsed.data.approverEmail,
    mobile: parsed.data.approverMobile,
  };
  offer.accounts = {
    name: parsed.data.accountsName,
    email: parsed.data.accountsEmail,
    notes: parsed.data.accountsNotes ?? '',
  };
  if (!state.payWorkers.some((row) => row.name === offer.name)) {
    state.payWorkers.unshift({
      id: offer.workerId ?? offer.id,
      name: offer.name,
      role: offer.role,
      site: offer.site,
      startDate: offer.startDate,
      checklist: { jobadder: false, letter: false, contract: false, whs: false, atd: false, astute: false },
      payrollReady: false,
      super12Active: false,
    });
  }
  await writePortalState(state);
  refreshPay();
  redirect('/portal/pay/offers?approved=1');
}

export async function togglePayStep(form: FormData) {
  const me = await requireMember();
  if (me.role === 'viewer') throw new Error('Not allowed');
  const workerId = String(form.get('workerId') ?? '');
  const key = String(form.get('key') ?? '') as PayChecklistKey;
  const state = await readPortalState();
  const worker = state.payWorkers.find((row) => row.id === workerId);
  if (!worker || !(key in worker.checklist) || key === 'astute') throw new Error('That payroll item was not found.');
  worker.checklist[key] = !worker.checklist[key];
  await writePortalState(state);
  refreshPay();
}

export async function setAstuteGate(form: FormData) {
  const me = await requireMember();
  if (me.role === 'viewer') throw new Error('Not allowed');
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
