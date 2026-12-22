'use client';

import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useState } from 'react';
import { addSite, saveBrand, saveCompany, saveCredit, saveSupervisors, signTerms, uploadCreditPdf, type SetupState } from '@/lib/hire/setup-actions';
import type { SupervisorPair } from '@/lib/hire/supervisors';
import { PLAN_GUARANTEE, PLAN_ORDER, PLAN_TIERS, SMS_ALLOWANCES, SMS_OVERAGE, aud, audCents, signupOffer, type PlanTier } from '@/lib/hire/plans';
import { discountedAmount, type AppliedDiscountView } from '@/lib/hire/discount-view';
import { TERMS_OF_BUSINESS } from '@/lib/hire/terms';
import type { BillingReceipt, HireCustomer } from '@/lib/hire/customer';
import { fmtDate } from '@/lib/hire/format';
import type { SetupStep } from '@/lib/hire/setup';
import type { SetupRecord } from '@/lib/hire/setup-docs-types';
import { SignaturePad } from '@/components/hire/SignaturePad';
import { BrandLogoField } from '@/components/hire/BrandLogoField';

function Notice({ state }: { state: SetupState }) {
  if (state.error) return <div className="banner err" role="alert">{state.error}</div>;
  if (state.message) return <div className="banner ok">{state.message}</div>;
  return null;
}

function signedLine(signedOn: string, signedTime: string) {
  return `Signed ${signedOn} at ${signedTime} AWST`;
}

function awstToday() {
  return new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Perth', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date());
}

export function SetupBoard(props: {
  customer: HireCustomer;
  sites: { id: string; name: string; address?: string | null }[];
  receipts: BillingReceipt[];
  steps: SetupStep[];
  record: SetupRecord;
  canEdit: boolean;
  canUploadCredit: boolean;
  billingSummary?: string | null;
  discount?: AppliedDiscountView | null;
  supervisors: SupervisorPair;
}) {
  const c = props.customer;
  const router = useRouter();
  const [plan, setPlan] = useState<PlanTier>((c.plan_tier as PlanTier) || 'silver');
  const [discount, setDiscount] = useState<AppliedDiscountView | null>(props.discount ?? null);
  const [discountCode, setDiscountCode] = useState('');
  const [discountError, setDiscountError] = useState('');
  const [discountBusy, setDiscountBusy] = useState(false);
  const [billingNote, setBillingNote] = useState('');
  const [billingError, setBillingError] = useState('');
  const [busy, setBusy] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [creditOpen, setCreditOpen] = useState(false);
  const [company, companyAction, companyPending] = useActionState(saveCompany, {});
  const [site, siteAction, sitePending] = useActionState(addSite, {});
  const [terms, termsAction, termsPending] = useActionState(signTerms, {});
  const [brand, brandAction, brandPending] = useActionState(saveBrand, {});
  const [credit, creditAction, creditPending] = useActionState(saveCredit, {});
  const [upload, uploadAction, uploadPending] = useActionState(uploadCreditPdf, {});
  const [supervisors, supervisorAction, supervisorPending] = useActionState(saveSupervisors, {});
  const done = props.steps.filter((step) => step.done).length;
  const termsSigned = !!c.terms_signed_on || !!props.record.terms;
  const creditSigned = c.setup_credit_application_done || !!props.record.credit;
  const signatureDate = awstToday();
  const [closedTermsMessage, setClosedTermsMessage] = useState<string>();
  const [closedCreditMessage, setClosedCreditMessage] = useState<string>();

  useEffect(() => {
    if (terms.message && terms.message !== closedTermsMessage) {
      setClosedTermsMessage(terms.message);
      setTermsOpen(false);
    }
  }, [terms.message, closedTermsMessage]);
  useEffect(() => {
    if (credit.message && credit.message !== closedCreditMessage) {
      setClosedCreditMessage(credit.message);
      setCreditOpen(false);
    }
  }, [credit.message, closedCreditMessage]);
  useEffect(() => {
    setDiscount(props.discount ?? null);
  }, [props.discount]);

  async function applyDiscount() {
    setDiscountBusy(true);
    setDiscountError('');
    try {
      const res = await fetch('/api/portal/setup/discount', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: discountCode }),
      });
      const data = (await res.json()) as { discount?: AppliedDiscountView; error?: string };
      if (!res.ok || !data.discount) {
        setDiscountError(data.error || 'Discount code not recognised');
        return;
      }
      setDiscount(data.discount);
      setDiscountCode('');
      router.refresh();
    } catch {
      setDiscountError('Discount code not recognised');
    } finally {
      setDiscountBusy(false);
    }
  }

  async function removeDiscount() {
    setDiscountBusy(true);
    setDiscountError('');
    try {
      const res = await fetch('/api/portal/setup/discount', { method: 'DELETE' });
      if (!res.ok) {
        setDiscountError('Could not remove the discount code.');
        return;
      }
      setDiscount(null);
      setDiscountCode('');
      router.refresh();
    } catch {
      setDiscountError('Could not remove the discount code.');
    } finally {
      setDiscountBusy(false);
    }
  }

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
      if (data.url && !data.url.startsWith('/portal/setup?billing=success')) window.location.href = data.url;
      else if (data.url) router.refresh();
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
        <form action={supervisorAction} className="setup-stack">
          <Notice state={supervisors} />
          <div className="lab">Default Supervisors / Timesheet Approvers</div>
          <p className="setup-copy">These two contacts pre-fill every Cobba Pay quote. A site template can override them for that site.</p>
          <div className="lab">Supervisor 1</div>
          <div className="grid g4">
            <label className="fld"><span>Full name</span><input name="supervisor1Name" required defaultValue={props.supervisors.supervisor1.name} disabled={!props.canEdit} /></label>
            <label className="fld"><span>Position</span><input name="supervisor1Position" required defaultValue={props.supervisors.supervisor1.position} disabled={!props.canEdit} /></label>
            <label className="fld"><span>Mobile</span><input name="supervisor1Mobile" required defaultValue={props.supervisors.supervisor1.mobile} disabled={!props.canEdit} /></label>
            <label className="fld"><span>Email</span><input name="supervisor1Email" type="email" required defaultValue={props.supervisors.supervisor1.email} disabled={!props.canEdit} /></label>
          </div>
          <div className="lab">Supervisor 2</div>
          <div className="grid g4">
            <label className="fld"><span>Full name</span><input name="supervisor2Name" required defaultValue={props.supervisors.supervisor2.name} disabled={!props.canEdit} /></label>
            <label className="fld"><span>Position</span><input name="supervisor2Position" required defaultValue={props.supervisors.supervisor2.position} disabled={!props.canEdit} /></label>
            <label className="fld"><span>Mobile</span><input name="supervisor2Mobile" required defaultValue={props.supervisors.supervisor2.mobile} disabled={!props.canEdit} /></label>
            <label className="fld"><span>Email</span><input name="supervisor2Email" type="email" required defaultValue={props.supervisors.supervisor2.email} disabled={!props.canEdit} /></label>
          </div>
          {props.canEdit && <button className="btn orange" disabled={supervisorPending}>{supervisorPending ? 'Saving…' : 'Save default supervisors'}</button>}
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
        <div className="lab" style={{ color: 'var(--orange)' }}>03 · Subscription and billing</div>
        <div className="plan-terms">
          <p><b>No lock-in contracts.</b> Rolling subscription, billed every 4 weeks.</p>
          <p><b>Billed every 4 weeks</b> from the sign-up date{c.active_since ? ` (${fmtDate(c.active_since)})` : ''}.</p>
          <p><b>4 weeks’ notice</b> to cancel from the notice date.</p>
        </div>
        <p className="plan-guarantee">{PLAN_GUARANTEE}</p>
        <div className="lab">Plans / Pricing</div>
        <div className="discount-box">
          <label className="fld" htmlFor="discount-code"><span>Discount code</span>
            <div className="discount-row">
              <input
                id="discount-code"
                value={discountCode}
                onChange={(event) => setDiscountCode(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                disabled={!props.canEdit || discountBusy || !!discount}
              />
              {discount ? (
                props.canEdit && <button type="button" className="btn ghost" disabled={discountBusy} onClick={() => void removeDiscount()}>Remove</button>
              ) : (
                props.canEdit && <button type="button" className="btn ghost" disabled={discountBusy || !discountCode.trim()} onClick={() => void applyDiscount()}>Apply</button>
              )}
            </div>
          </label>
          {discount && <span className="pill green" role="status">{discount.statusLabel}</span>}
          {discountError && <p className="discount-error" role="alert">{discountError}</p>}
        </div>
        <div className="plan-grid" role="radiogroup" aria-label="Subscription plan">
          {PLAN_ORDER.map((tier) => {
            const item = PLAN_TIERS[tier];
            const offer = signupOffer(tier);
            const percent = discount?.discountPercent ?? 0;
            const billed = discountedAmount(item.monthlyExGst, percent);
            const incl = discountedAmount(item.monthlyIncGst, percent);
            const billedLabel = percent >= 100 ? '$0' : `$${billed.toLocaleString('en-AU')}`;
            const gstLabel = percent >= 100 ? 'Free — 100% discount applied' : percent > 0 ? `${aud(incl)} incl. GST` : item.subtitle;
            return (
              <button key={tier} type="button" role="radio" aria-checked={plan === tier} className={`plan-card ${tier}${offer.popular ? ' popular' : ''}`} onClick={() => setPlan(tier)}>
                <span className="radio" aria-hidden="true" />
                <span className="plan-card-top">
                  <b>{item.label}</b>
                  {offer.badge ? <span className={`plan-popular${tier === 'gold' ? ' full' : ''}`}>{offer.badge}</span> : null}
                </span>
                <strong>{billedLabel}<span> / 4 wks</span></strong>
                <em>{gstLabel}</em>
                <ul>
                  {item.points.map((point) => <li key={point.label}><b>{point.label}:</b> {point.text}</li>)}
                </ul>
              </button>
            );
          })}
        </div>
        <div className="cost-breakdown">
          <h3 className="cost-title">Billed at Cost on Top (Zero Markup)</h3>
          <p className="setup-copy">These items are direct debited on top of the subscription, at cost, with zero markup.</p>
          <div className="cost-row">
            <b>Dedicated branded mobile number and SMS</b>
            <p>Each client gets a dedicated branded mobile number. Bronze includes 200 SMS per 4 weeks, Silver includes 1,000 SMS, and Gold includes 2,000 SMS. Usage above the included SMS is billed at cost, {SMS_OVERAGE}.</p>
            <ul>
              {SMS_ALLOWANCES.map((row) => <li key={row.tier}>{row.tier} — {row.allowance}</li>)}
              <li>SMS above the included allowance — {SMS_OVERAGE}</li>
            </ul>
          </div>
          <div className="cost-row">
            <b>SEEK job ads</b>
            <p>All SEEK job ads are 30-day Branded StandOut advertisements. Approximate pricing is subject to the ad post, based on SEEK’s live rate for the role category and location at posting. Invoiced and direct debited at exact cost price, with zero markup.</p>
          </div>
          <div className="cost-row">
            <b>Pre-employment medicals</b>
            <p>Invoiced and direct debited at exact cost price, with zero markup, using negotiated supplier rates and early access to sharp supplier pricing.</p>
          </div>
          <div className="cost-row">
            <b>Cobba Pay</b>
            <p>Included on Gold only, with 0% recruitment margin and no temp-to-perm sign-over fee. Gold includes up to 10 active workers. Additional active workers are +$450 per worker per 4 weeks, or Enterprise. Bronze and Silver do not include Cobba Pay. Clients only pay statutory on-costs required by Australian state legislation, including Superannuation, Payroll Tax and Workers’ Compensation.</p>
          </div>
        </div>
        <div className="banner ok">Instant COBBA BOT-branded receipts go to {c.billing_email || 'the billing email on file'}.</div>
        {props.billingSummary && <div className="banner ok" role="status">{props.billingSummary}</div>}
        {billingError && <div className="banner err" role="alert">{billingError}</div>}
        {billingNote && <div className="banner ok">{billingNote}</div>}
        <div className="setup-actions">
          {props.canEdit && <button type="button" className="btn orange" disabled={busy} onClick={() => startBilling('checkout')}>{discount?.discountPercent === 100 ? `Confirm ${PLAN_TIERS[plan].label} · $0 due` : c.subscription_status === 'active' ? 'Change Stripe subscription' : 'Set up Stripe subscription'}</button>}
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

      <section className="card pad form-card doc-card" id="terms">
        <div className="doc-head">
          <div>
            <div className="lab" style={{ color: 'var(--orange)' }}>04 · Terms of Business</div>
            <h2>Terms of Business</h2>
            <p className="setup-copy">Rolling subscription, billed every 4 weeks, with 4 weeks’ notice and no lock-in.</p>
          </div>
          <span className={termsSigned ? 'pill green' : 'pill orange'}>{termsSigned ? 'Signed' : 'Awaiting signature'}</span>
        </div>
        {props.record.terms ? (
          <p className="setup-copy">{props.record.terms.signatoryName} · {props.record.terms.position} · {signedLine(props.record.terms.signature.signedOn, props.record.terms.signature.signedTime)}</p>
        ) : c.terms_signed_on ? (
          <p className="setup-copy">Signed {fmtDate(c.terms_signed_on)}.</p>
        ) : null}
        <Notice state={terms} />
        <button type="button" className="btn orange" onClick={() => setTermsOpen(true)}>{termsSigned ? 'Review Terms of Business' : 'Open & Sign Terms of Business'}</button>
      </section>

      <section className="card pad form-card" id="brand">
        <div className="lab" style={{ color: 'var(--orange)' }}>05 · Your brand</div>
        <form action={brandAction} className="setup-stack">
          <Notice state={brand} />
          <div className="grid g2">
            <BrandLogoField initialUrl={c.brand_logo_url ?? ''} disabled={!props.canEdit} />
            <label className="fld"><span>Brand colour</span><input name="brandColour" required defaultValue={c.brand_colour ?? '#7cc4ff'} disabled={!props.canEdit} /></label>
          </div>
          {props.canEdit && <button className="btn orange" disabled={brandPending}>{brandPending ? 'Saving…' : 'Save brand'}</button>}
        </form>
      </section>

      <section className="card pad form-card doc-card" id="credit">
        <div className="doc-head">
          <div>
            <div className="lab" style={{ color: 'var(--orange)' }}>06 · Credit application, credit check & insurance</div>
            <h2>Credit Application</h2>
            <p className="setup-copy">Completed upfront from day one. It is not deferred to Cobba Pay.</p>
          </div>
          <span className={creditSigned ? 'pill green' : 'pill orange'}>{creditSigned ? 'Signed' : 'Awaiting signature'}</span>
        </div>
        {props.record.credit ? (
          <p className="setup-copy">{props.record.credit.legalName} · {props.record.credit.signatoryName} · {signedLine(props.record.credit.signature.signedOn, props.record.credit.signature.signedTime)}</p>
        ) : creditSigned ? (
          <p className="setup-copy">Credit application, credit check and insurance are on file.</p>
        ) : null}
        {(creditSigned || props.record.creditPdfStored) && (
        <div className="credit-doc">
          <div className="credit-doc-mark">PDF</div>
          <div className="grow">
            <b>Credit Application</b>
            <small>{props.record.creditPdfName || 'credit-application.pdf'}</small>
            {props.record.credit ? (
              <small>{props.record.credit.legalName} · ABN {props.record.credit.abnAcn} · signed {props.record.credit.signature.signedOn} · accounts {props.record.credit.accountsPhone}</small>
            ) : (
              <small>Signed credit application on file</small>
            )}
          </div>
          {props.record.creditPdfStored ? (
            <a className="btn ghost" href="/api/portal/setup/credit-pdf" target="_blank" rel="noreferrer">Open PDF</a>
          ) : (
            <span className="pill green">On file</span>
          )}
        </div>
        )}
        {creditSigned && props.record.credit ? (
          <div className="credit-preview-card" aria-label="Credit Application preview">
            <div className="lab">Credit Application preview</div>
            <b>{props.record.credit.legalName}</b>
            <span>ABN {props.record.credit.abnAcn}</span>
            <span>{props.record.credit.businessAddress}</span>
            <span>Accounts {props.record.credit.accountsName} · {props.record.credit.accountsEmail} · {props.record.credit.accountsPhone}</span>
            <span>Credit limit {props.record.credit.creditLimit}</span>
            <span>Signed {props.record.credit.signature.signedOn} by {props.record.credit.signatoryName}</span>
          </div>
        ) : null}
        <div className="credit-upload">
          <b>Credit Application PDF</b>
          {props.canUploadCredit && (
            <form action={uploadAction} className="setup-stack">
              <Notice state={upload} />
              <label className="fld drop-zone"><span>Upload Credit Application PDF, or browse</span><input className="sr-file" name="creditPdf" type="file" accept="application/pdf,.pdf" /></label>
              <button className="btn ghost" disabled={uploadPending}>{uploadPending ? 'Uploading…' : 'Upload Credit Application PDF'}</button>
            </form>
          )}
        </div>
        <Notice state={credit} />
        {props.canEdit && <button type="button" className="btn orange" onClick={() => setCreditOpen(true)}>{creditSigned ? 'Review credit application' : 'Open & Complete Credit Application'}</button>}
      </section>

      {termsOpen && (
        <div className="modal-back" role="presentation" onClick={() => setTermsOpen(false)}>
          <div className="modal setup-modal" role="dialog" aria-modal="true" aria-labelledby="terms-title" onClick={(event) => event.stopPropagation()}>
            <div className="doc-head">
              <h2 id="terms-title">Terms of Business</h2>
              <button type="button" className="btn ghost" onClick={() => setTermsOpen(false)}>Close</button>
            </div>
            <div className="terms-doc">
              {TERMS_OF_BUSINESS.map((clause) => (
                <article key={clause.title}>
                  <b>{clause.title}</b>
                  <p>{clause.body}</p>
                </article>
              ))}
            </div>
            <form action={termsAction} className="setup-stack">
              <Notice state={terms} />
              <label className="check"><input type="checkbox" name="agree" disabled={!props.canEdit} /> I have read and agree to the Terms of Business.</label>
              <div className="grid g2">
                <label className="fld"><span>Signatory name</span><input name="signatoryName" required disabled={!props.canEdit} /></label>
                <label className="fld"><span>Position</span><input name="position" required disabled={!props.canEdit} /></label>
              </div>
              <SignaturePad disabled={!props.canEdit} />
              <p className="setup-copy">Date {signatureDate} AWST. The acceptance is timestamped when you sign.</p>
              {props.canEdit && <button className="btn orange" disabled={termsPending}>{termsPending ? 'Signing…' : 'Sign Terms of Business'}</button>}
            </form>
          </div>
        </div>
      )}

      {creditOpen && (
        <div className="modal-back" role="presentation" onClick={() => setCreditOpen(false)}>
          <div className="modal setup-modal" role="dialog" aria-modal="true" aria-labelledby="credit-title" onClick={(event) => event.stopPropagation()}>
            <div className="doc-head">
              <h2 id="credit-title">Credit Application</h2>
              <button type="button" className="btn ghost" onClick={() => setCreditOpen(false)}>Close</button>
            </div>
            <form action={creditAction} className="setup-stack">
              <Notice state={credit} />
              {props.record.creditPdfStored && (
                <p className="setup-copy">Company Credit Application PDF: <a href="/api/portal/setup/credit-pdf" target="_blank" rel="noreferrer">{props.record.creditPdfName || 'credit-application.pdf'}</a></p>
              )}
              <div className="grid g2">
                <label className="fld"><span>Company legal name</span><input name="legalName" required defaultValue={props.record.credit?.legalName || c.name} disabled={!props.canEdit} /></label>
                <label className="fld"><span>ABN / ACN</span><input name="abnAcn" required defaultValue={props.record.credit?.abnAcn || c.abn || ''} disabled={!props.canEdit} /></label>
              </div>
              <label className="fld"><span>Trading name</span><input name="tradingName" required defaultValue={props.record.credit?.tradingName || c.name} disabled={!props.canEdit} /></label>
              <label className="fld"><span>Business address</span><textarea name="businessAddress" required rows={2} defaultValue={props.record.credit?.businessAddress || c.business_address || ''} disabled={!props.canEdit} /></label>
              <div className="grid g3e">
                <label className="fld"><span>Accounts contact name</span><input name="accountsName" required defaultValue={props.record.credit?.accountsName || ''} disabled={!props.canEdit} /></label>
                <label className="fld"><span>Accounts email</span><input name="accountsEmail" type="email" required defaultValue={props.record.credit?.accountsEmail || c.billing_email || ''} disabled={!props.canEdit} /></label>
                <label className="fld"><span>Accounts phone</span><input name="accountsPhone" required defaultValue={props.record.credit?.accountsPhone || ''} disabled={!props.canEdit} /></label>
              </div>
              <div className="grid g2">
                <label className="fld"><span>Director / authorised signatory</span><input name="signatoryName" required defaultValue={props.record.credit?.signatoryName || ''} disabled={!props.canEdit} /></label>
                <label className="fld"><span>Position / title</span><input name="signatoryTitle" required defaultValue={props.record.credit?.signatoryTitle || ''} disabled={!props.canEdit} /></label>
              </div>
              <label className="fld"><span>Trade references (optional)</span><textarea name="tradeReferences" rows={2} defaultValue={props.record.credit?.tradeReferences || ''} disabled={!props.canEdit} /></label>
              <label className="fld"><span>Requested credit limit</span><input name="creditLimit" required placeholder="$25,000" defaultValue={props.record.credit?.creditLimit || ''} disabled={!props.canEdit} /></label>
              <SignaturePad disabled={!props.canEdit} />
              <p className="setup-copy">Date {signatureDate} AWST. The acceptance is timestamped when you sign.</p>
              {props.canEdit && <button className="btn orange" disabled={creditPending}>{creditPending ? 'Saving…' : 'Sign credit application'}</button>}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
