'use server';

import { revalidatePath } from 'next/cache';
import { getCustomer, getOnboardPeople } from './data';
import { candidateName, fmtDate } from './format';
import { sendEmail } from './integrations/graph';
import { sendSms } from './integrations/sms';
import { safeOrigin } from '@/lib/http/origin';
import { requireNucrewTeam } from './team-gate';
import { isPayPackKind, PAY_PACK_KINDS, PAY_PACK_LABELS, PAYROLL_DOC_KINDS, PAYROLL_DOC_LABELS, type PayPackKind } from './pay-pack';
import { ensurePayrollTemplates } from './payroll-templates';
import { buildPayPackPdf } from './pay-pack-pdf';
import { readPayMasterFile, readPayMasters, readPayPacks, writePayMaster, writePayPackPdf, writePayPackSend, writePaySignRecord } from './pay-pack-store';
import { escapeHtml, payAlertHtml, sendPayrollAlert } from './pay-mail';
import { readPortalState, writePortalState } from './portal-state';
import { requireMember } from './session';

function refreshPay() {
  revalidatePath('/portal/pay', 'layout');
}

function startLabel(value: string | null) {
  if (!value) return 'To be confirmed';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return value;
  return fmtDate(value, 'Australia/Perth');
}

async function contactFor(workerId: string, name: string, customerId: string) {
  const people = await getOnboardPeople(customerId);
  const person = people.find((row) => row.id === workerId || candidateName(row.candidate) === name);
  return {
    email: person?.candidate.email ?? null,
    mobile: person?.candidate.mobile ?? null,
  };
}

export async function savePayCandidateEmail(form: FormData): Promise<{ error: string } | { ok: true }> {
  await requireNucrewTeam();
  const me = await requireMember();
  const workerId = String(form.get('workerId') ?? '');
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Add the candidate email.' };
  const state = await readPortalState();
  const worker = state.payWorkers.find((row) => row.id === workerId);
  if (!worker) return { error: 'That worker was not found.' };
  worker.email = email;
  await writePortalState(state);
  refreshPay();
  return { ok: true };
}

async function sendOne(input: {
  customerId: string;
  workerId: string;
  kind: PayPackKind;
  origin: string;
}): Promise<{ error: string } | { link: string; title: string; email: string }> {
  const state = await readPortalState();
  const worker = state.payWorkers.find((row) => row.id === input.workerId);
  if (!worker) return { error: 'That worker was not found.' };
  const masters = await readPayMasters(input.customerId);
  const master = masters[input.kind];
  const bytes = master ? await readPayMasterFile(input.customerId, input.kind) : null;
  if (!master || !bytes) return { error: `Upload the ${PAY_PACK_LABELS[input.kind]} master first.` };
  const lookedUp = await contactFor(worker.id, worker.name, input.customerId);
  const email = (worker.email || lookedUp.email || '').trim();
  const mobile = worker.mobile || lookedUp.mobile;
  if (!email) return { error: `Add ${worker.name}'s email before sending the e-sign pack.` };
  if (!worker.email || !worker.mobile) {
    worker.email = email;
    worker.mobile = mobile;
    await writePortalState(state);
  }
  const customer = await getCustomer(input.customerId);
  const offer = state.offers.find((row) => row.workerId === worker.id || row.name === worker.name);
  const particulars = {
    title: PAY_PACK_LABELS[input.kind],
    candidateName: worker.name,
    candidateEmail: email,
    companyName: customer?.name || 'Client',
    companyAbn: customer?.abn || '',
    role: worker.role,
    site: worker.site,
    startDate: startLabel(worker.startDate),
    rate: worker.rate || offer?.rate || 'As quoted',
    roster: worker.roster || offer?.roster || 'As quoted',
  };
  const pdf = await buildPayPackPdf(bytes, master.contentType, particulars);
  const token = crypto.randomUUID().replace(/-/g, '');
  const sentAt = new Date().toISOString();
  await writePayPackPdf(input.customerId, token, pdf);
  await writePaySignRecord({
    token,
    customerId: input.customerId,
    workerId: worker.id,
    kind: input.kind,
    ...particulars,
    status: 'sent',
    sentAt,
    signedAt: null,
    signatureName: null,
  });
  await writePayPackSend(input.customerId, worker.id, input.kind, { token, status: 'sent', sentAt, signedAt: null, to: email });
  const link = `${input.origin}/pay/sign/${token}`;
  const html = `<p>Hi ${escapeHtml(particulars.candidateName)},</p><p>Please review and sign your ${escapeHtml(particulars.title)} for ${escapeHtml(particulars.companyName)}.</p><p>Role: ${escapeHtml(particulars.role)}<br>Site: ${escapeHtml(particulars.site)}<br>Start date: ${escapeHtml(particulars.startDate)}<br>Approved quote: ${escapeHtml(particulars.rate)} · ${escapeHtml(particulars.roster)}</p><p><a href="${escapeHtml(link)}">Open and sign</a></p><p>This email was sent from hello@cobbabot.com.au.</p>`;
  try {
    await sendEmail({ name: worker.name, email }, `Please sign: ${particulars.title} · ${particulars.companyName}`, html);
  } catch {
    // Local review still records the send and shows the signing link.
  }
  if (mobile) {
    try {
      await sendSms(mobile, `COBBA BOT: please sign your ${particulars.title} for ${particulars.companyName}: ${link}`);
    } catch {
      // SMS is optional when the mailbox send is the record of delivery.
    }
  }
  return { link, title: particulars.title, email };
}

export async function generateAndSendPayPack(form: FormData): Promise<{ error: string } | { ok: true; message: string }> {
  await requireNucrewTeam();
  const me = await requireMember();
  const workerId = String(form.get('workerId') ?? '');
  const kind = String(form.get('kind') ?? '');
  const origin = await safeOrigin();
  const sent: string[] = [];
  if (kind === 'pack') {
    const masters = await readPayMasters(me.customerId);
    const ready = PAY_PACK_KINDS.filter((row) => masters[row]);
    if (!ready.length) return { error: 'Upload at least one master template first.' };
    for (const row of ready) {
      const result = await sendOne({ customerId: me.customerId, workerId, kind: row, origin });
      if ('error' in result) return result;
      sent.push(result.title);
    }
  } else if (isPayPackKind(kind)) {
    const result = await sendOne({ customerId: me.customerId, workerId, kind, origin });
    if ('error' in result) return result;
    sent.push(result.title);
  } else {
    return { error: 'Pick the e-sign document to send.' };
  }
  refreshPay();
  return { ok: true, message: `Sent ${sent.join(', ')} for electronic signature.` };
}

async function syncWorkerReady(customerId: string, workerId: string) {
  const [state, packs, masters] = await Promise.all([readPortalState(), readPayPacks(customerId), readPayMasters(customerId)]);
  const worker = state.payWorkers.find((row) => row.id === workerId);
  if (!worker) return;
  const required = PAYROLL_DOC_KINDS.filter((kind) => masters[kind] && masters[kind]?.active !== false);
  const signed = required.length > 0 && required.every((kind) => packs[workerId]?.[kind]?.status === 'signed');
  const ready = signed && Boolean(worker.placementConfirmed) && Boolean(worker.astuteReady);
  worker.payrollReady = ready;
  worker.super12Active = ready;
  await writePortalState(state);
}

export async function activatePayrollTemplate(form: FormData) {
  await requireNucrewTeam();
  const me = await requireMember();
  const kind = String(form.get('kind') ?? '');
  if (!(PAYROLL_DOC_KINDS as readonly string[]).includes(kind)) return { error: 'Choose a payroll document.' };
  const masters = await readPayMasters(me.customerId);
  const master = masters[kind as (typeof PAYROLL_DOC_KINDS)[number]];
  const bytes = await readPayMasterFile(me.customerId, kind as (typeof PAYROLL_DOC_KINDS)[number]);
  if (!master || !bytes) return { error: 'Drop the document before saving the template.' };
  await writePayMaster(me.customerId, kind as (typeof PAYROLL_DOC_KINDS)[number], bytes, { ...master, active: true, savedAt: new Date().toISOString() });
  refreshPay();
  return { ok: true as const };
}

export async function generateWorkerPayroll(form: FormData): Promise<{ error: string } | { ok: true; message: string }> {
  await requireNucrewTeam();
  const me = await requireMember();
  const workerId = String(form.get('workerId') ?? '');
  await ensurePayrollTemplates(me.customerId);
  const masters = await readPayMasters(me.customerId);
  const ready = PAYROLL_DOC_KINDS.filter((kind) => masters[kind]?.active !== false && masters[kind]);
  if (!ready.length) return { error: 'Save at least one payroll document template first.' };
  const origin = await safeOrigin();
  const sent: string[] = [];
  for (const kind of ready) {
    const result = await sendPayrollDocument({ customerId: me.customerId, workerId, kind, origin });
    if ('error' in result) return result;
    sent.push(result.title);
  }
  await syncWorkerReady(me.customerId, workerId);
  refreshPay();
  return { ok: true, message: `Sent ${sent.length} document${sent.length === 1 ? '' : 's'} for e-sign.` };
}

async function sendPayrollDocument(input: {
  customerId: string;
  workerId: string;
  kind: (typeof PAYROLL_DOC_KINDS)[number];
  origin: string;
}): Promise<{ error: string } | { title: string }> {
  const state = await readPortalState();
  const worker = state.payWorkers.find((row) => row.id === input.workerId);
  if (!worker) return { error: 'That worker was not found.' };
  const masters = await readPayMasters(input.customerId);
  const master = masters[input.kind];
  const bytes = master ? await readPayMasterFile(input.customerId, input.kind) : null;
  if (!master || !bytes || master.active === false) return { error: `Save the ${PAYROLL_DOC_LABELS[input.kind]} template first.` };
  const lookedUp = await contactFor(worker.id, worker.name, input.customerId);
  const email = (worker.email || lookedUp.email || '').trim();
  if (!email) return { error: `Add ${worker.name}'s email before sending the e-sign pack.` };
  worker.email = email;
  worker.mobile = worker.mobile || lookedUp.mobile;
  await writePortalState(state);
  const customer = await getCustomer(input.customerId);
  const offer = state.offers.find((row) => row.workerId === worker.id || row.name === worker.name);
  const title = PAYROLL_DOC_LABELS[input.kind];
  const particulars = {
    title,
    candidateName: worker.name,
    candidateEmail: email,
    companyName: customer?.name || 'Client',
    companyAbn: customer?.abn || '',
    role: worker.role,
    site: worker.site,
    startDate: startLabel(worker.startDate),
    rate: worker.rate || offer?.rate || 'As quoted',
    roster: worker.roster || offer?.roster || 'As quoted',
  };
  const pdf = await buildPayPackPdf(bytes, master.contentType, particulars);
  const token = crypto.randomUUID().replace(/-/g, '');
  const sentAt = new Date().toISOString();
  await writePayPackPdf(input.customerId, token, pdf);
  await writePaySignRecord({
    token,
    customerId: input.customerId,
    workerId: worker.id,
    kind: input.kind,
    ...particulars,
    status: 'sent',
    sentAt,
    signedAt: null,
    signatureName: null,
  });
  await writePayPackSend(input.customerId, worker.id, input.kind, { token, status: 'sent', sentAt, signedAt: null, to: email });
  const link = `${input.origin}/pay/sign/${token}`;
  const html = `<p>Hi ${escapeHtml(particulars.candidateName)},</p><p>Please review and sign your ${escapeHtml(title)}.</p><p>Role: ${escapeHtml(particulars.role)}<br>Site: ${escapeHtml(particulars.site)}<br>Start date: ${escapeHtml(particulars.startDate)}<br>Pay rate: ${escapeHtml(particulars.rate)}</p><p><a href="${escapeHtml(link)}">Open and sign</a></p><p>Sent from hello@cobbabot.com.au.</p>`;
  try {
    await sendEmail({ name: worker.name, email }, `Please sign: ${title}`, html);
  } catch {
    // The signing link is still stored when mailbox delivery is unavailable.
  }
  return { title };
}

export async function setPayrollAdminGate(form: FormData) {
  const actor = await requireNucrewTeam();
  void actor;
  const me = await requireMember();
  const workerId = String(form.get('workerId') ?? '');
  const gate = String(form.get('gate') ?? '');
  if (gate !== 'placementConfirmed' && gate !== 'astuteReady') throw new Error('That check was not found.');
  const state = await readPortalState();
  const worker = state.payWorkers.find((row) => row.id === workerId);
  if (!worker) throw new Error('That worker was not found.');
  worker[gate] = !worker[gate];
  await writePortalState(state);
  await syncWorkerReady(me.customerId, workerId);
  refreshPay();
}

export async function routeSignedPayrollDocument(record: { candidateName: string; title: string; role: string; site: string; startDate: string; customerId: string; workerId: string }) {
  const { mkdir, writeFile } = await import('node:fs/promises');
  const { hireDemoEnabled } = await import('./demo-flag');
  const lines = [
    `${record.candidateName} signed ${record.title}.`,
    `${record.role} · ${record.site} · start ${record.startDate}`,
    'The completed document has been routed to hello@cobbabot.com.au.',
  ];
  if (hireDemoEnabled()) {
    await mkdir('/tmp/cobba-signed-docs', { recursive: true });
    await writeFile('/tmp/cobba-signed-docs/latest.json', JSON.stringify({ to: 'hello@cobbabot.com.au', lines, at: new Date().toISOString() }, null, 2));
  }
  try {
    await sendEmail({ name: 'COBBA BOT', email: 'hello@cobbabot.com.au' }, `Signed · ${record.title} · ${record.candidateName}`, payAlertHtml(lines));
  } catch {
    // The signed status still records the route to hello@cobbabot.com.au.
  }
  await syncWorkerReady(record.customerId, record.workerId);
}

export async function notifyPayPackSigned(record: { candidateName: string; title: string; companyName: string }) {
  try {
    await sendPayrollAlert(`E-sign complete · ${record.candidateName}`, [
      `${record.candidateName} signed the ${record.title} for ${record.companyName}.`,
      'The Cobba Pay checklist has been updated.',
    ]);
  } catch {
    // Signing stays complete if the payroll ping cannot be sent.
  }
}
