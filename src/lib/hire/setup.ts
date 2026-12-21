export type SetupCustomer = {
  name: string;
  abn: string | null;
  business_address?: string | null;
  billing_email?: string | null;
  hiring_manager_name?: string | null;
  hiring_manager_email?: string | null;
  hiring_manager_mobile?: string | null;
  mobilisation_contact_name?: string | null;
  mobilisation_contact_email?: string | null;
  mobilisation_contact_mobile?: string | null;
  billing_on_file: string | null;
  subscription_status?: string | null;
  plan_tier?: string | null;
  terms_signed_on: string | null;
  brand_logo_url: string | null;
  brand_colour?: string | null;
  setup_credit_application_done: boolean;
  approval_status?: string | null;
  setup_submitted_at?: string | null;
  account_approved_at?: string | null;
  account_approved_by?: string | null;
};

export type SetupStep = { key: string; title: string; detail: string; done: boolean };

const filled = (value: string | null | undefined) => !!value?.trim();

export function setupSteps(customer: SetupCustomer, siteCount: number): SetupStep[] {
  const companyDone = [
    customer.name, customer.abn, customer.business_address, customer.billing_email,
    customer.hiring_manager_name, customer.hiring_manager_email, customer.hiring_manager_mobile,
    customer.mobilisation_contact_name, customer.mobilisation_contact_email, customer.mobilisation_contact_mobile,
  ].every(filled);
  const billingDone = customer.subscription_status === 'active' && filled(customer.billing_on_file) && filled(customer.plan_tier);
  return [
    {
      key: 'company',
      title: 'Company details & key contacts',
      detail: companyDone ? `${customer.name} · billing ${customer.billing_email}` : 'Company, billing email, Hiring Manager and Mobilisation Contact',
      done: companyDone,
    },
    {
      key: 'sites',
      title: 'Sites and workplaces',
      detail: siteCount > 0 ? `${siteCount} saved ${siteCount === 1 ? 'site' : 'sites'}` : 'Add at least one saved site',
      done: siteCount > 0,
    },
    {
      key: 'billing',
      title: 'Stripe monthly subscription & billing',
      detail: billingDone ? `${customer.plan_tier} · ${customer.billing_on_file} · billed every 4 weeks` : 'Bronze, Silver or Gold, billed every 4 weeks from the sign-up date',
      done: billingDone,
    },
    {
      key: 'terms',
      title: 'Terms of business',
      detail: customer.terms_signed_on ? `Signed ${new Intl.DateTimeFormat('en-AU', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Australia/Perth' }).format(new Date(customer.terms_signed_on))}` : 'Read and e-sign the Terms of Business',
      done: !!customer.terms_signed_on,
    },
    {
      key: 'brand',
      title: 'Your brand',
      detail: customer.brand_logo_url && customer.brand_colour ? 'Logo and brand colour saved' : 'Logo and brand colour',
      done: filled(customer.brand_logo_url) && filled(customer.brand_colour),
    },
    {
      key: 'credit',
      title: 'Credit application, credit check & insurance',
      detail: customer.setup_credit_application_done ? 'Credit application signed' : 'Complete and e-sign the credit application',
      done: customer.setup_credit_application_done,
    },
  ];
}

export function setupDoneCount(customer: SetupCustomer, siteCount: number) {
  return setupSteps(customer, siteCount).filter((step) => step.done).length;
}

/** All 6 set-up steps have green ticks. */
export function isSetupFilled(customer: SetupCustomer, sites: { id: string }[]) {
  return setupSteps(customer, sites.length).every((step) => step.done);
}

/** An authorised person at hello@ has approved the account. */
export function isAccountApproved(customer: SetupCustomer) {
  return customer.approval_status === 'approved' && !!customer.account_approved_at;
}

/** The rest of the portal unlocks only after the 6 steps are filled and the account is approved. */
export function isPortalUnlocked(customer: SetupCustomer, sites: { id: string }[]) {
  return isSetupFilled(customer, sites) && isAccountApproved(customer);
}

/** All 6 green ticks are required before a live client can enter the portal. */
export function isSetupComplete(customer: SetupCustomer, sites: { id: string }[]) {
  return isSetupFilled(customer, sites);
}

export function portalPathIsGated(path: string) {
  return path.startsWith('/portal/hire') || path.startsWith('/portal/onboard') || path.startsWith('/portal/pay') || path === '/portal/settings';
}
