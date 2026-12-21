'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireMember } from './session';
import { createAdmin } from './admin';
import { hireDemoEnabled } from './demo-flag';
import { getCustomer, getSites } from './data';
import { isSetupFilled } from './setup';
import { approvalInbox, approvalLink } from './approval';
import { approvalRequestEmailHtml } from './approval-email';
import { sendEmail } from './integrations/graph';
import { safeOrigin } from '@/lib/http/origin';
import { PLAN_TIERS, type PlanTier } from './plans';
import { perthStamp, readSetupRecord, writeCreditPdf, writeSetupRecord } from './setup-docs';
import type { SignatureRecord } from './setup-docs-types';
import { cleanSupervisor, supervisorsComplete } from './supervisors';

export type SetupState = { ok?: boolean; error?: string; message?: string };

const email = z.string().trim().email('Add a valid email');
const mobile = z.string().trim().min(8, 'Add a mobile number').max(20);

const CompanySchema = z.object({
  name: z.string().trim().min(2, 'Add the company name'),
  abn: z.string().trim().min(11, 'Add the ABN'),
  businessAddress: z.string().trim().min(4, 'Add the business address'),
  billingEmail: email,
  hiringManagerName: z.string().trim().min(2, 'Add the Hiring Manager name'),
  hiringManagerEmail: email,
  hiringManagerMobile: mobile,
  mobilisationContactName: z.string().trim().min(2, 'Add the Mobilisation Contact name'),
  mobilisationContactEmail: email,
  mobilisationContactMobile: mobile,
});

function canEdit(role: string) {
  return role === 'admin' || role === 'manager';
}

function refresh() {
  revalidatePath('/portal/setup');
  revalidatePath('/portal', 'layout');
}

function readSignature(form: FormData): SignatureRecord | { error: string } {
  const kind = form.get('signatureKind') === 'drawn' ? 'drawn' : 'typed';
  const text = String(form.get('signatureText') ?? '').trim();
  const png = String(form.get('signaturePng') ?? '').trim();
  if (kind === 'typed' && text.length < 2) return { error: 'Type your signature.' };
  if (kind === 'drawn' && (!png.startsWith('data:image/png;base64,') || png.length > 180_000)) return { error: 'Draw your signature.' };
  const stamp = perthStamp();
  return { kind, text: kind === 'typed' ? text : '', png: kind === 'drawn' ? png : '', ...stamp };
}

export async function saveCompany(_prev: SetupState, form: FormData): Promise<SetupState> {
  const me = await requireMember();
  if (!canEdit(me.role)) return { error: 'You need manager access to update Customer Set-up.' };
  const parsed = CompanySchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check the company details' };
  if (hireDemoEnabled()) return { ok: true, message: 'Company details and key contacts saved.' };
  const f = parsed.data;
  const { error } = await createAdmin().from('customers').update({
    name: f.name,
    abn: f.abn,
    business_address: f.businessAddress,
    billing_email: f.billingEmail,
    hiring_manager_name: f.hiringManagerName,
    hiring_manager_email: f.hiringManagerEmail,
    hiring_manager_mobile: f.hiringManagerMobile,
    mobilisation_contact_name: f.mobilisationContactName,
    mobilisation_contact_email: f.mobilisationContactEmail,
    mobilisation_contact_mobile: f.mobilisationContactMobile,
  }).eq('id', me.customerId);
  if (error) return { error: 'Could not save the company details.' };
  refresh();
  return { ok: true, message: 'Company details and key contacts saved.' };
}

const SupervisorSchema = z.object({
  supervisor1Name: z.string().trim().min(2, 'Add Supervisor 1 full name').max(80),
  supervisor1Position: z.string().trim().min(2, 'Add Supervisor 1 position').max(80),
  supervisor1Mobile: mobile,
  supervisor1Email: email,
  supervisor2Name: z.string().trim().min(2, 'Add Supervisor 2 full name').max(80),
  supervisor2Position: z.string().trim().min(2, 'Add Supervisor 2 position').max(80),
  supervisor2Mobile: mobile,
  supervisor2Email: email,
});

export async function saveSupervisors(_prev: SetupState, form: FormData): Promise<SetupState> {
  const me = await requireMember();
  if (!canEdit(me.role)) return { error: 'You need manager access to update Customer Set-up.' };
  const parsed = SupervisorSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check the supervisor details.' };
  const supervisors = {
    supervisor1: cleanSupervisor({
      name: parsed.data.supervisor1Name,
      position: parsed.data.supervisor1Position,
      mobile: parsed.data.supervisor1Mobile,
      email: parsed.data.supervisor1Email,
    }),
    supervisor2: cleanSupervisor({
      name: parsed.data.supervisor2Name,
      position: parsed.data.supervisor2Position,
      mobile: parsed.data.supervisor2Mobile,
      email: parsed.data.supervisor2Email,
    }),
  };
  if (!supervisorsComplete(supervisors)) return { error: 'Add both default supervisors.' };
  const record = await readSetupRecord(me.customerId);
  await writeSetupRecord(me.customerId, { ...record, supervisors });
  refresh();
  revalidatePath('/portal/pay', 'layout');
  return { ok: true, message: 'Default supervisors saved. Cobba Pay quotes will pre-fill these contacts.' };
}

export async function addSite(_prev: SetupState, form: FormData): Promise<SetupState> {
  const me = await requireMember();
  if (!canEdit(me.role)) return { error: 'You need manager access to update Customer Set-up.' };
  const name = String(form.get('siteName') ?? '').trim();
  const address = String(form.get('siteAddress') ?? '').trim();
  if (name.length < 2) return { error: 'Add a site name.' };
  if (hireDemoEnabled()) return { ok: true, message: `${name} saved.` };
  const { error } = await createAdmin().from('hire_sites').insert({ customer_id: me.customerId, name, address: address || null });
  if (error) return { error: 'Could not save that site.' };
  refresh();
  return { ok: true, message: `${name} saved.` };
}

export async function signTerms(_prev: SetupState, form: FormData): Promise<SetupState> {
  const me = await requireMember();
  if (!canEdit(me.role)) return { error: 'You need manager access to update Customer Set-up.' };
  if (form.get('agree') !== 'on') return { error: 'Tick to confirm you have read and agree to the Terms of Business.' };
  const signatoryName = String(form.get('signatoryName') ?? '').trim();
  const position = String(form.get('position') ?? '').trim();
  if (signatoryName.length < 2) return { error: 'Add the signatory name.' };
  if (position.length < 2) return { error: 'Add the signatory position.' };
  const signature = readSignature(form);
  if ('error' in signature) return signature;
  const record = await readSetupRecord(me.customerId);
  await writeSetupRecord(me.customerId, { ...record, terms: { signatoryName, position, signature } });
  if (!hireDemoEnabled()) {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Perth', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const { error } = await createAdmin().from('customers').update({ terms_signed_on: today }).eq('id', me.customerId);
    if (error) return { error: 'Could not save the terms acknowledgement.' };
  }
  refresh();
  return { ok: true, message: `Terms of Business signed on ${signature.signedOn} at ${signature.signedTime} AWST.` };
}

export async function saveBrand(_prev: SetupState, form: FormData): Promise<SetupState> {
  const me = await requireMember();
  if (!canEdit(me.role)) return { error: 'You need manager access to update Customer Set-up.' };
  const colour = String(form.get('brandColour') ?? '').trim();
  if (!/^#[0-9a-fA-F]{6}$/.test(colour)) return { error: 'Add a brand colour as a 6-digit hex value.' };
  const file = form.get('brandLogoFile');
  let logo = String(form.get('brandLogo') ?? '').trim();
  if (file instanceof File && file.size > 0) {
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type) && !/\.(png|jpe?g|webp|svg)$/i.test(file.name)) {
      return { error: 'Upload a PNG, JPG, WEBP or SVG logo.' };
    }
    if (file.size > 2_000_000) return { error: 'The logo must be under 2 MB.' };
    const bytes = Buffer.from(await file.arrayBuffer());
    logo = `data:${file.type || 'image/png'};base64,${bytes.toString('base64')}`;
    if (!hireDemoEnabled()) {
      try {
        const path = `brand/${me.customerId}/logo`;
        await createAdmin().storage.from('documents').upload(path, bytes, { contentType: file.type || 'image/png', upsert: true });
        const pub = createAdmin().storage.from('documents').getPublicUrl(path);
        if (pub.data.publicUrl) logo = pub.data.publicUrl;
      } catch {
        // Keep the uploaded preview if storage is not available yet.
      }
    }
  }
  if (!logo) return { error: 'Upload your logo.' };
  if (hireDemoEnabled()) {
    const { writeDemoBrand } = await import('./demo-brand');
    await writeDemoBrand(me.customerId, { brand_logo_url: logo, brand_colour: colour });
    refresh();
    return { ok: true, message: 'Brand saved.' };
  }
  const { error } = await createAdmin().from('customers').update({ brand_logo_url: logo, brand_colour: colour }).eq('id', me.customerId);
  if (error) return { error: 'Could not save the brand.' };
  refresh();
  return { ok: true, message: 'Brand saved.' };
}

export async function uploadCreditPdf(_prev: SetupState, form: FormData): Promise<SetupState> {
  const me = await requireMember();
  if (me.role !== 'admin') return { error: 'Only an admin can upload the Credit Application PDF.' };
  const file = form.get('creditPdf');
  if (!(file instanceof File) || file.size < 1) return { error: 'Choose the Credit Application PDF.' };
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return { error: 'Upload a PDF.' };
  if (file.size > 8_000_000) return { error: 'The Credit Application PDF must be under 8 MB.' };
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.subarray(0, 4).toString() !== '%PDF') return { error: 'Upload a PDF.' };
  await writeCreditPdf(me.customerId, bytes);
  const record = await readSetupRecord(me.customerId);
  await writeSetupRecord(me.customerId, { ...record, creditPdfName: file.name.slice(0, 120), creditPdfStored: true });
  refresh();
  return { ok: true, message: `${file.name} uploaded.` };
}

export async function saveCredit(_prev: SetupState, form: FormData): Promise<SetupState> {
  const me = await requireMember();
  if (!canEdit(me.role)) return { error: 'You need manager access to update Customer Set-up.' };
  const legalName = String(form.get('legalName') ?? '').trim();
  const abnAcn = String(form.get('abnAcn') ?? '').trim();
  const tradingName = String(form.get('tradingName') ?? '').trim();
  const businessAddress = String(form.get('businessAddress') ?? '').trim();
  const accountsName = String(form.get('accountsName') ?? '').trim();
  const accountsEmail = String(form.get('accountsEmail') ?? '').trim();
  const accountsPhone = String(form.get('accountsPhone') ?? '').trim();
  const signatoryName = String(form.get('signatoryName') ?? '').trim();
  const signatoryTitle = String(form.get('signatoryTitle') ?? '').trim();
  const tradeReferences = String(form.get('tradeReferences') ?? '').trim();
  const creditLimit = String(form.get('creditLimit') ?? '').trim();
  if (legalName.length < 2) return { error: 'Add the company legal name.' };
  if (abnAcn.length < 9) return { error: 'Add the ABN or ACN.' };
  if (tradingName.length < 2) return { error: 'Add the trading name.' };
  if (businessAddress.length < 4) return { error: 'Add the business address.' };
  if (accountsName.length < 2 || !accountsEmail.includes('@') || accountsPhone.length < 8) return { error: 'Add the accounts contact name, email and phone.' };
  if (signatoryName.length < 2 || signatoryTitle.length < 2) return { error: 'Add the director or authorised signatory name and position.' };
  if (!creditLimit) return { error: 'Add the requested credit limit.' };
  const signature = readSignature(form);
  if ('error' in signature) return signature;
  const record = await readSetupRecord(me.customerId);
  await writeSetupRecord(me.customerId, {
    ...record,
    credit: {
      legalName, abnAcn, tradingName, businessAddress, accountsName, accountsEmail, accountsPhone,
      signatoryName, signatoryTitle, tradeReferences, creditLimit, signature,
    },
  });
  if (!hireDemoEnabled()) {
    const { error } = await createAdmin().from('customers').update({
      setup_credit_application_done: true,
      setup_credit_check_ref: record.creditPdfName || 'Signed credit application',
    }).eq('id', me.customerId);
    if (error) return { error: 'Could not save the credit application.' };
  }
  refresh();
  return { ok: true, message: `Credit application signed on ${signature.signedOn} at ${signature.signedTime} AWST.` };
}

export async function submitSetupForApproval(_prev: SetupState, _form: FormData): Promise<SetupState> {
  const me = await requireMember();
  if (!canEdit(me.role)) return { error: 'You need manager access to submit Customer Set-up.' };
  const [customer, sites] = await Promise.all([getCustomer(me.customerId), getSites(me.customerId)]);
  if (!customer) return { error: 'Customer not found.' };
  if (!isSetupFilled(customer, sites)) return { error: 'Complete all 6 set-up steps before submitting for approval.' };
  if (customer.approval_status === 'approved' && customer.account_approved_at) {
    return { ok: true, message: 'This account is already approved.' };
  }
  if (hireDemoEnabled()) {
    return { ok: true, message: 'Submitted for approval. The portal stays locked until hello@cobbabot.com.au approves the account.' };
  }

  const db = createAdmin();
  const submittedAt = new Date().toISOString();
  const { error } = await db.from('customers').update({
    approval_status: 'pending_approval',
    setup_submitted_at: customer.setup_submitted_at || submittedAt,
  }).eq('id', me.customerId);
  if (error) return { error: 'Could not submit Customer Set-up for approval.' };

  const approveUrl = approvalLink(await safeOrigin(), me.customerId);
  if (!approveUrl) return { error: 'Approval signing is not configured yet.' };
  const plan = customer.plan_tier && customer.plan_tier in PLAN_TIERS ? PLAN_TIERS[customer.plan_tier as PlanTier].label : (customer.plan_tier || 'Not selected');
  try {
    await sendEmail(
      { name: 'COBBA BOT approvals', email: approvalInbox() },
      `Approve COBBA BOT account: ${customer.name}`,
      approvalRequestEmailHtml({
        companyName: customer.name,
        abn: customer.abn || 'Not provided',
        plan,
        hiringManager: `${customer.hiring_manager_name || ''} · ${customer.hiring_manager_email || ''} · ${customer.hiring_manager_mobile || ''}`.trim(),
        mobilisationContact: `${customer.mobilisation_contact_name || ''} · ${customer.mobilisation_contact_email || ''} · ${customer.mobilisation_contact_mobile || ''}`.trim(),
        approveUrl,
      }),
    );
  } catch (err) {
    console.error(err);
    refresh();
    return { error: 'Set-up is pending approval, but the approval email could not be sent. Submit again to retry the email.' };
  }
  refresh();
  return { ok: true, message: 'Submitted for approval. The portal stays locked until an authorised person at hello@cobbabot.com.au approves the account.' };
}
