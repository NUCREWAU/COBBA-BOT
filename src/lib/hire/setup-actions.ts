'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireMember } from './session';
import { createAdmin } from './admin';
import { hireDemoEnabled } from './demo-flag';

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

export async function addSite(_prev: SetupState, form: FormData): Promise<SetupState> {
  const me = await requireMember();
  if (!canEdit(me.role)) return { error: 'You need manager access to update Customer Set-up.' };
  const name = String(form.get('siteName') ?? '').trim();
  const address = String(form.get('siteAddress') ?? '').trim();
  if (name.length < 2) return { error: 'Add a site name.' };
  if (hireDemoEnabled()) return { ok: true, message: `${name} saved.` };
  const { error } = await createAdmin().from('sites').insert({ customer_id: me.customerId, name, address: address || null });
  if (error) return { error: 'Could not save that site.' };
  refresh();
  return { ok: true, message: `${name} saved.` };
}

export async function signTerms(_prev: SetupState, form: FormData): Promise<SetupState> {
  const me = await requireMember();
  if (!canEdit(me.role)) return { error: 'You need manager access to update Customer Set-up.' };
  if (form.get('agree') !== 'on') return { error: 'Tick to confirm you have read and signed the terms of business.' };
  if (hireDemoEnabled()) return { ok: true, message: 'Terms of business signed.' };
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: me.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const { error } = await createAdmin().from('customers').update({ terms_signed_on: today }).eq('id', me.customerId);
  if (error) return { error: 'Could not save the terms acknowledgement.' };
  refresh();
  return { ok: true, message: 'Terms of business signed.' };
}

export async function saveBrand(_prev: SetupState, form: FormData): Promise<SetupState> {
  const me = await requireMember();
  if (!canEdit(me.role)) return { error: 'You need manager access to update Customer Set-up.' };
  const logo = String(form.get('brandLogo') ?? '').trim();
  const colour = String(form.get('brandColour') ?? '').trim();
  if (!logo) return { error: 'Add a logo URL.' };
  if (!/^#[0-9a-fA-F]{6}$/.test(colour)) return { error: 'Add a brand colour as a 6-digit hex value.' };
  if (hireDemoEnabled()) return { ok: true, message: 'Brand saved.' };
  const { error } = await createAdmin().from('customers').update({ brand_logo_url: logo, brand_colour: colour }).eq('id', me.customerId);
  if (error) return { error: 'Could not save the brand.' };
  refresh();
  return { ok: true, message: 'Brand saved.' };
}

export async function saveCredit(_prev: SetupState, form: FormData): Promise<SetupState> {
  const me = await requireMember();
  if (!canEdit(me.role)) return { error: 'You need manager access to update Customer Set-up.' };
  if (form.get('creditDone') !== 'on') return { error: 'Confirm the credit application, credit check and insurance are complete.' };
  const ref = String(form.get('creditRef') ?? '').trim();
  if (hireDemoEnabled()) return { ok: true, message: 'Credit application, credit check and insurance marked complete.' };
  const { error } = await createAdmin().from('customers').update({
    setup_credit_application_done: true,
    setup_credit_check_ref: ref || null,
  }).eq('id', me.customerId);
  if (error) return { error: 'Could not save the credit application.' };
  refresh();
  return { ok: true, message: 'Credit application, credit check and insurance marked complete.' };
}
