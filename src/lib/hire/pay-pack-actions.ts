'use server';

import { revalidatePath } from 'next/cache';
import { getCustomer, getOnboardPeople } from './data';
import { candidateName, fmtDate } from './format';
import { sendEmail } from './integrations/graph';
import { sendSms } from './integrations/sms';
import { safeOrigin } from '@/lib/http/origin';
import { isNucrewAdmin } from './nucrew';
import { isPayPackKind, PAY_PACK_KINDS, PAY_PACK_LABELS, type PayPackKind } from './pay-pack';
import { buildPayPackPdf } from './pay-pack-pdf';
import { readPayMasterFile, readPayMasters, writePayPackPdf, writePayPackSend, writePaySignRecord } from './pay-pack-store';
import { escapeHtml, sendPayrollAlert } from './pay-mail';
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
  const me = await requireMember();
  if (!isNucrewAdmin(me, String(form.get('nucrew') ?? '') === '1')) return { error: 'Not allowed' };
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
  const me = await requireMember();
  if (!isNucrewAdmin(me, String(form.get('nucrew') ?? '') === '1')) return { error: 'Not allowed' };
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
