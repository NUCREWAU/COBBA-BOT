import { requireMember } from '@/lib/hire/session';
import { getCustomer } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { PaySetupForm } from '@/components/hire/PaySetupForm';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { paySetupComplete, readPortalState } from '@/lib/hire/portal-state';
import { readSetupRecord } from '@/lib/hire/setup-docs';
import { resolvedSupervisors } from '@/lib/hire/supervisors';

export const metadata = { title: 'Company and billing' };

export default async function PayCompanyPage() {
  const me = await requireMember();
  const [customer, state, setup] = await Promise.all([getCustomer(me.customerId), readPortalState(), readSetupRecord(me.customerId)]);
  if (!customer) return null;
  const complete = paySetupComplete(state.paySetup);
  const accountsName = setup.credit?.accountsName || '';
  const accountsEmail = setup.credit?.accountsEmail || customer.billing_email || '';
  const accountsPhone = setup.credit?.accountsPhone || '';
  const supervisors = resolvedSupervisors(setup.supervisors, hireDemoEnabled());
  return (
    <>
      <PageHeader product="pay" title="Company & billing" sub="Step 1. Company details come straight from Customer Set-up. Confirm two timesheet approvers and the billing email before pending offers unlock." />
      <section className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="lab" style={{ color: 'var(--pay)' }}>From Customer Set-up</div>
        <p style={{ margin: 0 }}><b>{customer.name}</b> · ABN {customer.abn || 'Not provided'}</p>
        <p style={{ margin: 0, color: 'var(--soft)' }}>{customer.business_address || 'Business address not saved'}</p>
        <p style={{ margin: 0, color: 'var(--soft)' }}>Hiring Manager: {customer.hiring_manager_name} · {customer.hiring_manager_email} · {customer.hiring_manager_mobile}</p>
        <p style={{ margin: 0, color: 'var(--soft)' }}>Mobilisation Contact: {customer.mobilisation_contact_name} · {customer.mobilisation_contact_email} · {customer.mobilisation_contact_mobile}</p>
        <p style={{ margin: 0, color: 'var(--soft)' }}>Billing & Accounts email: {customer.billing_email || 'Not saved'}</p>
        {(accountsName || accountsEmail || accountsPhone) && (
          <p style={{ margin: 0, color: 'var(--soft)' }}>Accounts contact: {[accountsName, accountsEmail, accountsPhone].filter(Boolean).join(' · ')}</p>
        )}
        <span className={complete ? 'pill green' : 'pill orange'}>{complete ? 'Step 1 complete' : 'Step 1 to confirm'}</span>
      </section>
      <section className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="lab" style={{ color: 'var(--pay)' }}>Payment terms</div>
        <p style={{ margin: 0, color: 'var(--soft)', lineHeight: 1.5 }}>Zero markup. Clients pay only the statutory on-costs required by Australian state legislation. There is no sign-over period, and workers can move permanently at any time with a AUD $0 fee.</p>
        <p style={{ margin: 0, color: 'var(--soft)', lineHeight: 1.5 }}>Invoiced every Wednesday to the Billing & Accounts email.</p>
        <p style={{ margin: 0, color: 'var(--soft)', lineHeight: 1.5 }}>7-day payment terms, direct debited from the bank account saved in Customer Set-up. Stripe confirms that bank account with a $0.01 micro-deposit verification.</p>
      </section>
      {me.role !== 'viewer' && (
        <PaySetupForm
          billingEmail={state.paySetup.billingEmail || customer.billing_email || ''}
          approver1={state.paySetup.approver1 ?? { name: supervisors.supervisor1.name, position: supervisors.supervisor1.position, email: supervisors.supervisor1.email, mobile: supervisors.supervisor1.mobile }}
          approver2={state.paySetup.approver2 ?? { name: supervisors.supervisor2.name, position: supervisors.supervisor2.position, email: supervisors.supervisor2.email, mobile: supervisors.supervisor2.mobile }}
          demo={hireDemoEnabled()}
        />
      )}
    </>
  );
}
