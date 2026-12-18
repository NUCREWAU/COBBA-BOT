"use client";

import { useMemo, useState } from "react";
import { ActionForm } from "@/components/app/action-form";
import { saveBusinessProfile, saveTenantLogo } from "@/lib/platform/actions";

type Checks = {
  logo: boolean;
  name: boolean;
  address: boolean;
  abn: boolean;
  acn: boolean;
  phone: boolean;
  packEmail: boolean;
};

const FIELDS: { key: keyof Checks; label: string }[] = [
  { key: "logo", label: "Logo upload" },
  { key: "name", label: "Business name" },
  { key: "address", label: "Business address" },
  { key: "abn", label: "ABN" },
  { key: "acn", label: "ACN" },
  { key: "phone", label: "Phone number" },
  { key: "packEmail", label: "Completed onboarding pack email" },
];

function digits(value: string) {
  return value.replace(/\D/g, "");
}

export function BusinessWizard({
  writer,
  ready,
  logoSaved,
  logoSrc,
  unlocked,
  initial,
}: {
  writer: boolean;
  ready: boolean;
  logoSaved: boolean;
  logoSrc: string | null;
  unlocked: boolean;
  initial: { name: string; address: string; abn: string; acn: string; phone: string; packEmail: string };
}) {
  const [name, setName] = useState(initial.name);
  const [address, setAddress] = useState(initial.address);
  const [abn, setAbn] = useState(initial.abn);
  const [acn, setAcn] = useState(initial.acn);
  const [phone, setPhone] = useState(initial.phone);
  const [packEmail, setPackEmail] = useState(initial.packEmail);
  const checks = useMemo<Checks>(
    () =>
      unlocked
        ? { logo: true, name: true, address: true, abn: true, acn: true, phone: true, packEmail: true }
        : {
            logo: logoSaved,
            name: name.trim().length > 0,
            address: address.trim().length >= 4,
            abn: digits(abn).length === 11,
            acn: digits(acn).length === 9,
            phone: digits(phone).length >= 8,
            packEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(packEmail.trim()),
          },
    [unlocked, logoSaved, name, address, abn, acn, phone, packEmail],
  );
  const done = FIELDS.filter((field) => checks[field.key]).length;
  const complete = unlocked || done === 7;
  return (
    <div className="business-wizard">
      <div className={complete ? "setup-gate is-complete" : "setup-gate"}>
        <p className="sheet-kicker">Completion gate</p>
        <strong>{complete ? "All 7 fields are in. The portal is open." : `${done} of 7 complete`}</strong>
        <ol>
          {FIELDS.map((field) => (
            <li key={field.key} className={checks[field.key] ? "is-done" : ""}>
              <span>{checks[field.key] ? "✓" : "○"}</span>
              {field.label}
            </li>
          ))}
        </ol>
      </div>
      {!ready ? (
        <p className="form-note">Business profile storage is not ready on this database yet. The rest of the portal stays open until that update is applied.</p>
      ) : null}
      {writer ? (
        <>
          <ActionForm action={saveTenantLogo} submit="Save logo">
            <label htmlFor="logo">1. Logo upload</label>
            {logoSrc ? (
              // The saved logo is served from this workspace.
              // eslint-disable-next-line @next/next/no-img-element
              <img className="brand-preview" src={logoSrc} alt={name || "Company logo"} />
            ) : (
              <p className="form-note">PNG, JPG or WebP, under 1.5 MB. This logo sits on candidate and referee pages.</p>
            )}
            <input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" required />
          </ActionForm>
          <ActionForm action={saveBusinessProfile} submit="Save business profile">
            <label htmlFor="business-name">2. Business name</label>
            <input id="business-name" name="name" required maxLength={160} value={name} onChange={(event) => setName(event.target.value)} />
            <label htmlFor="business-address">3. Business address</label>
            <input id="business-address" name="address" required maxLength={240} value={address} onChange={(event) => setAddress(event.target.value)} />
            <label htmlFor="business-abn">4. ABN</label>
            <input id="business-abn" name="abn" required maxLength={14} inputMode="numeric" value={abn} onChange={(event) => setAbn(event.target.value)} placeholder="11 digits" />
            <label htmlFor="business-acn">5. ACN</label>
            <input id="business-acn" name="acn" required maxLength={11} inputMode="numeric" value={acn} onChange={(event) => setAcn(event.target.value)} placeholder="9 digits" />
            <label htmlFor="business-phone">6. Phone number</label>
            <input id="business-phone" name="phone" required maxLength={40} value={phone} onChange={(event) => setPhone(event.target.value)} />
            <label htmlFor="pack-email">7. Completed onboarding pack email</label>
            <input id="pack-email" name="packEmail" type="email" required maxLength={200} value={packEmail} onChange={(event) => setPackEmail(event.target.value)} />
          </ActionForm>
        </>
      ) : (
        <p className="form-note">An owner or admin needs to finish Business Setup before the rest of the portal opens.</p>
      )}
    </div>
  );
}
