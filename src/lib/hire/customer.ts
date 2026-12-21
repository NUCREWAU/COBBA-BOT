import type { SetupCustomer } from './setup';

export type HireCustomer = SetupCustomer & {
  id: string;
  timezone: string;
  ms_tenant_id: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  active_since: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  canceled_at: string | null;
  setup_credit_check_ref: string | null;
  approval_status: 'incomplete' | 'pending_approval' | 'approved';
  setup_submitted_at: string | null;
  account_approved_at: string | null;
  account_approved_by: string | null;
};

export type BillingReceipt = {
  id: string;
  receipt_number: string;
  description: string;
  subtotal_cents: number;
  gst_cents: number;
  total_cents: number;
  currency: string;
  paid_at: string;
  emailed_to: string;
  emailed_at: string | null;
  stripe_hosted_invoice_url: string | null;
  stripe_invoice_pdf: string | null;
};
