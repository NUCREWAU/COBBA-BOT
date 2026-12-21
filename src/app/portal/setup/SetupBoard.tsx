'use client';

import { useActionState, useState } from 'react';
import { addSite, saveBrand, saveCompany, saveCredit, signTerms, type SetupState } from '@/lib/hire/setup-actions';
import { PLAN_ORDER, PLAN_TIERS, aud, audCents, type PlanTier } from '@/lib/hire/plans';
import type { BillingReceipt, HireCustomer } from '@/lib/hire/customer';
import { fmtDate } from '@/lib/hire/format';
import type { SetupStep } from '@/lib/hire/setup';

function Notice({ state }: { state: SetupState }) {
  if (state.error) return <div className="banner err" role="alert">{state.error}</div>;
  if (state.message) return <div className="banner ok">{state.message}</div>;
  return null;
}

export function SetupBoard(props: {
  customer: HireCustomer;
  sites: { id: string; name: string; address?: string | null }[];
  receipts: BillingReceipt[];
  steps: SetupStep[];
  canEdit: boolean;
}) {
  const c = props.customer;
  const [plan, setPlan] = useState<PlanTier>((c.plan_tier as PlanTier) || 'silver');
  const [billingNote, setBillingNote] = useState('');
  const [billingError, setBillingError] = useState('');
  const [busy, setBusy] = useState(false);
  const [company, companyAction, companyPending] = useActionState(saveCompany, {});
  const [site, siteAction, sitePending] = useActionState(addSite, {});
  const [terms, termsAction, termsPending] = useActionState(signTerms, {});
  const [brand, brandAction, brandPending] = useActionState(saveBrand, {});
  const [credit, creditAction, creditPending] = useActionState(saveCredit, {});
  const done = props.steps.filter((step) => step.done).length;

  async function startBilling(kind: 'checkout' | 'portal') {
    setBusy(true);
    setBillingError('');
    setBillingNote('');
    try {
      const res = await fetch(kind === 'checkout' ? '/api/billing/checkout' : '/api/billing/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planTier: plan }),
      });
      const data = (await res.json()) as { url?: string; message?: string; error?: string };
      if (!res.ok || data.error) {
        setBillingError(data.error || 'Could not open Stripe.');
        return;
      }
      if (data.message) setBillingNote(data.message);
      if (data.url && !data.url.startsWith('/portal/setup')) window.location.href = data.url;
      else if (data.url) window.location.href = data.url;
    } catch {
      setBillingError('Could not open Stripe.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="setup-stack">
      <section className="card">
        <div className="card-h">Set-up checklist <small>{done}/6 green ticks</small></div>
        {props.steps.map((step, index) => (
          <div key={step.key} className="list-row">
            <span className={step.done ? 'tick on' : 'tick'} aria-hidden="true">{step.done ? '✓' : index + 1}</span>
            <div className="grow"><b>{step.title}</b><small>{step.detail}</small></div>
            <span className={step.done ? 'pill green' : 'pill orange'}>{step.done ? 'Done' : 'To do'}</span>
          </div>
        ))}
      </section>

      <section className="card pad form-card" id="company">
        <div className="lab" style={{ color: 'var(--orange)' }}>01 · Company details & key contacts</div>
        <form action={companyAction} className="setup-stack">
          <Notice state={company} />
          <div className="grid g2">
            <label className="fld"><span>Company name</span><input name="name" required defaultValue={c.name} disabled={!props.canEdit} /></label>
            <label className="fld"><span>ABN</span><input name="abn" required defaultValue={c.abn ?? ''} disabled={!props.canEdit} /></label>
          </div>
          <label className="fld"><span>Business address</span><textarea name="businessAddress" required rows={2} defaultValue={c.business_address ?? ''} disabled={!props.canEdit} /></label>
          <label className="fld"><span>Billing / accounts email</span><input name="billingEmail" type="email" required defaultValue={c.billing_email ?? ''} disabled={!props.canEdit} /></label>
          <div className="lab">Hiring Manager</div>
          <div className="grid g3e">
            <label className="fld"><span>Full name</span><input name="hiringManagerName" required defaultValue={c.hiring_manager_name ?? ''} disabled={!props.canEdit} /></label>
            <label className="fld"><span>Email</span><input name="hiringManagerEmail" type="email" required defaultValue={c.hiring_manager_email ?? ''} disabled={!props.canEdit} /></label>
            <label className="fld"><span>Mobile</span><input name="hiringManagerMobile" required defaultValue={c.hiring_manager_mobile ?? ''} disabled={!props.canEdit} /></label>
          </div>
          <div className="lab">Mobilisation Contact</div>
          <div className="grid g3e">
            <label className="fld"><span>Full name</span><input name="mobilisationContactName" required defaultValue={c.mobilisation_contact_name ?? ''} disabled={!props.canEdit} /></label>
            <label className="fld"><span>Email</span><input name="mobilisationContactEmail" type="email" required defaultValue={c.mobilisation_contact_email ?? ''} disabled={!props.canEdit} /></label>
            <label className="fld"><span>Mobile</span><input name="mobilisationContactMobile" required defaultValue={c.mobilisation_contact_mobile ?? ''} disabled={!props.canEdit} /></label>
          </div>
          {props.canEdit && <button className="btn orange" disabled={companyPending}>{companyPending ? 'Saving…' : 'Save company and contacts'}</button>}
        </form>
      </section>

      <section className="card pad form-card" id="sites">
        <div className="lab" style={{ color: 'var(--orange)' }}>02 · Sites and workplaces</div>
        {props.sites.map((siteRow) => (
          <div key={siteRow.id} className="list-row" style={{ paddingLeft: 0, paddingRight: 0 }}>
            <div className="grow"><b>{siteRow.name}</b><small>{siteRow.address || 'Saved workplace'}</small></div>
          </div>
        ))}
        <form action={siteAction} className="setup-stack">
          <Notice state={site} />
          <div className="grid g2">
            <label className="fld"><span>Site name</span><input name="siteName" placeholder="e.g. Head office" disabled={!props.canEdit} /></label>
            <label className="fld"><span>Address</span><input name="siteAddress" placeholder="e.g. Perth WA" disabled={!props.canEdit} /></label>
          </div>
          {props.canEdit && <button className="btn ghost" disabled={sitePending}>{sitePending ? 'Saving…' : 'Add site'}</button>}
        </form>
      </section>

      <section className="card pad form-card" id="billing">
        <div className="lab" style={{ color: 'var(--orange)' }}>03 · Stripe monthly subscription & billing</div>
        <p className="setup-copy">Cancel anytime. Billed monthly in AUD + GST from the active sign-up date{c.active_since ? ` (${fmtDate(c.active_since)})` : ''}. The payment method on file is also used for SEEK ad charges + GST.</p>
        <div className="grid g3e" role="radiogroup" aria-label="Monthly subscription">
          {PLAN_ORDER.map((tier) => {
            const item = PLAN_TIERS[tier];
            return (
              <button key={tier} type="button" role="radio" aria-checked={plan === tier} className="opt" onClick={() => setPlan(tier)}>
                <span className="radio" aria-hidden="true" />
                <b>{item.label}</b>
                <span>{aud(item.monthlyExGst)}/month + GST</span>
                <em>{aud(item.monthlyIncGst)} incl. GST</em>
              </button>
            );
          })}
        </div>
        <div className="banner ok">Instant COBBA BOT-branded receipts go to {c.billing_email || 'the billing email on file'}.</div>
        {billingError && <div className="banner err" role="alert">{billingError}</div>}
        {billingNote && <div className="banner ok">{billingNote}</div>}
        <div className="setup-actions">
          {props.canEdit && <button type="button" className="btn orange" disabled={busy} onClick={() => startBilling('checkout')}>{c.subscription_status === 'active' ? 'Change Stripe subscription' : 'Set up Stripe subscription'}</button>}
          {props.canEdit && <button type="button" className="btn ghost" disabled={busy} onClick={() => startBilling('portal')}>Manage or cancel in Stripe</button>}
        </div>
        <div className="lab">Recent receipts</div>
        {props.receipts.length === 0 && <p className="setup-copy">No receipts yet. The first paid invoice emails a COBBA BOT tax invoice straight away.</p>}
        {props.receipts.map((receipt) => (
          <div key={receipt.id} className="list-row" style={{ paddingLeft: 0, paddingRight: 0 }}>
            <div className="grow">
              <b>{receipt.receipt_number} · {audCents(receipt.total_cents)} incl. GST</b>
              <small>{receipt.description} · paid {fmtDate(receipt.paid_at)} · emailed to {receipt.emailed_to}</small>
            </div>
            <span className="pill green">Paid</span>
          </div>
        ))}
      </section>

      <section className="card pad form-card" id="terms">
        <div className="lab" style={{ color: 'var(--orange)' }}>04 · Terms of business</div>
        <p className="setup-copy">Read the COBBA BOT terms of business, then sign the acknowledgement. {c.terms_signed_on ? `Signed ${fmtDate(c.terms_signed_on)}.` : ''}</p>
        <form action={termsAction} className="setup-stack">
          <Notice state={terms} />
          <label className="check"><input type="checkbox" name="agree" defaultChecked={!!c.terms_signed_on} disabled={!props.canEdit} /> I have read and agree to the terms of business.</label>
          {props.canEdit && <button className="btn orange" disabled={termsPending}>{termsPending ? 'Saving…' : 'Sign terms'}</button>}
        </form>
      </section>

      <section className="card pad form-card" id="brand">
        <div className="lab" style={{ color: 'var(--orange)' }}>05 · Your brand</div>
        <form action={brandAction} className="setup-stack">
          <Notice state={brand} />
          <div className="grid g2">
            <label className="fld"><span>Logo URL</span><input name="brandLogo" required defaultValue={c.brand_logo_url ?? ''} disabled={!props.canEdit} /></label>
            <label className="fld"><span>Brand colour</span><input name="brandColour" required defaultValue={c.brand_colour ?? '#7cc4ff'} disabled={!props.canEdit} /></label>
          </div>
          {props.canEdit && <button className="btn orange" disabled={brandPending}>{brandPending ? 'Saving…' : 'Save brand'}</button>}
        </form>
      </section>

      <section className="card pad form-card" id="credit">
        <div className="lab" style={{ color: 'var(--orange)' }}>06 · Credit application, credit check & insurance</div>
        <p className="setup-copy">This is completed upfront from day one. It is not deferred to Cobba Pay.</p>
        <form action={creditAction} className="setup-stack">
          <Notice state={credit} />
          <label className="fld"><span>Credit check reference</span><input name="creditRef" defaultValue={c.setup_credit_check_ref ?? ''} disabled={!props.canEdit} /></label>
          <label className="check"><input type="checkbox" name="creditDone" defaultChecked={c.setup_credit_application_done} disabled={!props.canEdit} /> Credit application, credit check and insurance are complete.</label>
          {props.canEdit && <button className="btn orange" disabled={creditPending}>{creditPending ? 'Saving…' : 'Save credit application'}</button>}
        </form>
      </section>
    </div>
  );
}
