"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { ACCENT_SWATCHES, formatAbn, formatAuPhone, validAbn } from "@/lib/portal/abn";
import { DomainSetup } from "@/components/portal/domain-setup";
import { saveCompanySetup, type FormState } from "@/lib/portal/actions";

export type CompanyDraft = {
  name: string;
  trading: string;
  abn: string;
  acn: string;
  phone: string;
  street: string;
  locality: string;
  accent: string;
  sender: string;
  emails: string[];
  ccSite: boolean;
  ccMe: boolean;
  logo: boolean;
  domainRoot: string;
  customDomain: string;
  domainVerifiedAt: string | null;
};

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "CB";
}

export function CompanySetup({ initial, templates, writer }: { initial: CompanyDraft; templates: number; writer: boolean }) {
  const [state, action, pending] = useActionState(saveCompanySetup, null as FormState);
  const [name, setName] = useState(initial.name);
  const [trading, setTrading] = useState(initial.trading);
  const [abn, setAbn] = useState(formatAbn(initial.abn));
  const [acn, setAcn] = useState(initial.acn);
  const [phone, setPhone] = useState(formatAuPhone(initial.phone));
  const [logoPreview, setLogoPreview] = useState("");
  const [street, setStreet] = useState(initial.street);
  const [locality, setLocality] = useState(initial.locality);
  const [accent, setAccent] = useState(initial.accent);
  const [sender, setSender] = useState(initial.sender || initial.name);
  const [emails, setEmails] = useState(initial.emails);
  const [draftEmail, setDraftEmail] = useState("");
  const [ccSite, setCcSite] = useState(initial.ccSite);
  const [ccMe, setCcMe] = useState(initial.ccMe);
  const [logoName, setLogoName] = useState("");
  const abnOk = validAbn(abn);
  const acnOk = /^\d{9}$/.test(acn.replace(/\D/g, ""));
  const phoneOk = phone.replace(/\D/g, "").length >= 8;
  const emailOk = emails.length > 0;
  const logoOk = initial.logo || Boolean(logoName);
  const checks = [
    { label: "Business details", ok: Boolean(name.trim()) && abnOk && acnOk && phoneOk && street.trim().length >= 4 && locality.trim().length >= 2 },
    { label: "Logo and colour", ok: logoOk },
    { label: "Mobe Pack contacts", ok: emailOk },
    { label: "First template", ok: templates > 0 },
  ];
  const mark = useMemo(() => initials(trading || name), [trading, name]);
  const step = checks.findIndex((check) => !check.ok);
  return (
    <div className="setup-screen" style={{ ["--accent" as string]: accent }}>
      <header className="setup-top">
        <Link href="/app" className="portal-brand">
          <span className="portal-logo">CB</span>
          <strong>Cobba Bot</strong>
        </Link>
        <nav className="setup-steps">
          {["Business", "Brand", "Mobe Pack", "First template"].map((label, index) => (
            <a key={label} href={`#step-${index + 1}`} className={checks[index]?.ok ? "done" : index === step ? "now" : ""}>{checks[index]?.ok ? "✓ " : `${String(index + 1).padStart(2, "0")} `}{label}</a>
          ))}
        </nav>
      </header>
      <div className="setup-grid">
        <form action={action}>
          <p className="kicker">First login · a few minutes</p>
          <h1>Make it <span className="surname">yours.</span></h1>
          <p className="lede">Set up the business once. The logo, colour and details show on every screen, every email and every Mobe Pack.</p>
          <section id="step-1" className="portal-card pad">
            <div className="card-head"><p className="kicker">01 // Business details</p>{checks[0]?.ok ? <span className="chip hot">Looks right</span> : null}</div>
            <div className="form-grid">
              <label>Business name<input className="portal-field" name="name" required maxLength={160} value={name} onChange={(event) => setName(event.target.value)} disabled={!writer} /></label>
              <label>Trading name<input className="portal-field" name="trading" maxLength={160} value={trading} onChange={(event) => setTrading(event.target.value)} disabled={!writer} /></label>
              <label>ABN<input className="portal-field" name="abn" required inputMode="numeric" value={abn} onChange={(event) => setAbn(formatAbn(event.target.value))} disabled={!writer} />{abn.replace(/\D/g, "").length >= 11 && !abnOk ? <em className="form-error">That ABN does not pass the checksum.</em> : null}</label>
              <label>ACN<input className="portal-field" name="acn" required inputMode="numeric" value={acn} onChange={(event) => setAcn(event.target.value)} disabled={!writer} /></label>
              <label>Phone<input className="portal-field" name="phone" required inputMode="tel" value={phone} onChange={(event) => setPhone(formatAuPhone(event.target.value))} disabled={!writer} /></label>
              <label className="wide">Street address<input className="portal-field" name="street" required maxLength={180} value={street} onChange={(event) => setStreet(event.target.value)} disabled={!writer} /></label>
              <label className="wide">Suburb, state, postcode<input className="portal-field" name="locality" required maxLength={120} value={locality} onChange={(event) => setLocality(event.target.value)} disabled={!writer} /></label>
            </div>
          </section>
          <section id="step-2" className="portal-card pad">
            <p className="kicker">02 // Your brand</p>
            <div className="brand-row">
              <label className="logo-drop">
                {logoPreview || (initial.logo && !logoName) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoPreview || "/api/brand/logo"} alt="" />
                ) : (
                  <span className="portal-logo">{mark}</span>
                )}
                <strong>{logoName || "Drop your logo here"}</strong>
                <em>PNG, JPG, WebP or SVG</em>
                <input name="logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" disabled={!writer} onChange={(event) => {
                  const file = event.target.files?.[0];
                  setLogoName(file?.name ?? "");
                  if (!file) return setLogoPreview("");
                  const reader = new FileReader();
                  reader.onload = () => setLogoPreview(typeof reader.result === "string" ? reader.result : "");
                  reader.readAsDataURL(file);
                }} />
              </label>
              <div>
                <p>Accent colour</p>
                <div className="swatches">
                  {ACCENT_SWATCHES.map((swatch) => (
                    <button key={swatch} type="button" className={accent === swatch ? "on" : ""} style={{ background: swatch }} aria-label={swatch} onClick={() => setAccent(swatch)} />
                  ))}
                </div>
                <input type="hidden" name="accent" value={accent} />
                <label>Email sender name<input className="portal-field" name="sender" maxLength={120} value={sender} onChange={(event) => setSender(event.target.value)} disabled={!writer} /></label>
              </div>
            </div>
          </section>
          <DomainSetup writer={writer} initialRoot={initial.domainRoot} initialHost={initial.customDomain} verifiedAt={initial.domainVerifiedAt} />
          <section id="step-3" className="portal-card pad">
            <p className="kicker">03 // Where the Mobe Pack goes</p>
            <p>When a person hits 100%, the pack is ready to send to</p>
            <div className="email-chips">
              {emails.map((email) => (
                <span key={email} className="chip">{email} <button type="button" onClick={() => setEmails(emails.filter((item) => item !== email))} aria-label={`Remove ${email}`}>×</button></span>
              ))}
              <input
                className="portal-field"
                value={draftEmail}
                placeholder="Add an email"
                onChange={(event) => setDraftEmail(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  const next = draftEmail.trim().toLowerCase();
                  if (next.includes("@") && !emails.includes(next)) setEmails([...emails, next]);
                  setDraftEmail("");
                }}
                disabled={!writer}
              />
            </div>
            <input type="hidden" name="emails" value={emails.join(",")} />
            <label className="switch"><input type="checkbox" name="ccSite" checked={ccSite} onChange={(event) => setCcSite(event.target.checked)} disabled={!writer} /><i /> Also send to the client’s site contact</label>
            <label className="switch"><input type="checkbox" name="ccMe" checked={ccMe} onChange={(event) => setCcMe(event.target.checked)} disabled={!writer} /><i /> Copy me in</label>
            <p className="meta">A template can use a different address.</p>
          </section>
          {state?.message ? <p className="form-error">{state.message}</p> : null}
          <div className="setup-save">
            <Link className="btn-ghost" href="/app">Back</Link>
            <button className="btn" type="submit" disabled={!writer || pending}>{pending ? "Saving…" : "Save and build your first template →"}</button>
          </div>
        </form>
        <aside className="setup-preview">
          <p className="kicker">Live preview · your portal</p>
          <div className="portal-card preview-card">
            <div className="portal-brand">
              <span className="portal-logo" style={{ background: accent }}>{mark}</span>
              <span><strong>{trading || name || "Your company"}</strong><span>Mobilisation portal</span></span>
            </div>
            <h2>New hire</h2>
            <p className="meta">Role · Client</p>
            <div className="bar thick"><span style={{ width: "63%", background: accent }} /></div>
            {["Details", "Checks", "Site forms", "Licences"].map((label, index) => (
              <div key={label} className="preview-row"><span>{label}</span><span className="bar"><span style={{ width: `${80 - index * 18}%`, background: accent }} /></span></div>
            ))}
            <span className="btn" style={{ background: accent }}>Deploy</span>
          </div>
          <div className="portal-card pad">
            <p className="kicker">Setup</p>
            <ul className="checks">
              {checks.map((check) => <li key={check.label} className={check.ok ? "ok" : ""}>{check.ok ? "✓" : "○"} {check.label}</li>)}
            </ul>
            {templates > 0 ? <Link href="/app/setup">Open templates</Link> : <Link href="/app/setup?new=1">Build the first template</Link>}
          </div>
        </aside>
      </div>
    </div>
  );
}
