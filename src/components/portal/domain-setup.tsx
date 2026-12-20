"use client";

import { useMemo, useState } from "react";
import { DNS_CNAME_VALUE, normaliseRootDomain, onboardingHost } from "@/lib/brand/domain";

export function DomainSetup({
  writer,
  initialRoot,
  initialHost,
  verifiedAt,
}: {
  writer: boolean;
  initialRoot: string;
  initialHost: string;
  verifiedAt: string | null;
}) {
  const [root, setRoot] = useState(initialRoot);
  const [host, setHost] = useState(initialHost);
  const [verified, setVerified] = useState(Boolean(verifiedAt));
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState("");
  const preview = useMemo(() => onboardingHost(root) || (root.trim() ? "" : host), [root, host]);

  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
    } catch {
      setCopied("");
    }
  }

  async function save() {
    setPending(true);
    setMessage("");
    const response = await fetch("/api/brand/domain", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ root }),
    });
    const payload = (await response.json()) as { ok?: boolean; message?: string; customDomain?: string; verifiedAt?: string | null };
    setPending(false);
    if (!payload.ok) {
      setMessage(payload.message || "The domain could not be saved.");
      return;
    }
    setHost(payload.customDomain || preview);
    setVerified(Boolean(payload.verifiedAt));
    setMessage("Domain saved. Add the DNS record, then verify.");
  }

  async function verify() {
    setPending(true);
    setMessage("");
    const response = await fetch("/api/brand/domain/verify", { method: "POST" });
    const payload = (await response.json()) as { ok?: boolean; message?: string; verifiedAt?: string | null };
    setPending(false);
    if (!payload.ok) {
      setMessage(payload.message || "The domain is not verified yet.");
      setVerified(false);
      return;
    }
    setVerified(Boolean(payload.verifiedAt));
    setMessage("Domain verified. Candidate and referee links now use this address.");
  }

  return (
    <section id="step-domain" className="portal-card pad domain-setup">
      <div className="card-head">
        <p className="kicker">Your onboarding domain</p>
        {verified ? <span className="chip hot">Verified</span> : host ? <span className="chip">Waiting for DNS</span> : null}
      </div>
      <p>Enter the company domain. Candidate and referee links stay on the current address until this domain is verified.</p>
      <label>
        Company domain
        <input
          className="portal-field"
          value={root}
          placeholder="nucrew.com.au"
          disabled={!writer || pending}
          onChange={(event) => {
            setRoot(event.target.value);
            setVerified(false);
          }}
        />
      </label>
      <p className="meta">{preview ? `Links will use https://${preview}` : "The preview appears once the domain looks right."}</p>
      {preview ? (
        <div className="dns-record">
          <div><span>Type</span><strong>CNAME</strong><button type="button" className="btn-ghost" onClick={() => copy("type", "CNAME")}>{copied === "type" ? "Copied" : "Copy"}</button></div>
          <div><span>Name</span><strong>onboarding</strong><button type="button" className="btn-ghost" onClick={() => copy("name", "onboarding")}>{copied === "name" ? "Copied" : "Copy"}</button></div>
          <div><span>Value</span><strong>{DNS_CNAME_VALUE}</strong><button type="button" className="btn-ghost" onClick={() => copy("value", DNS_CNAME_VALUE)}>{copied === "value" ? "Copied" : "Copy"}</button></div>
        </div>
      ) : null}
      {message ? <p className="form-error">{message}</p> : null}
      <div className="domain-actions">
        <button className="btn" type="button" disabled={!writer || pending || !normaliseRootDomain(root)} onClick={() => void save()}>
          {pending ? "Saving…" : "Save domain"}
        </button>
        <button className="btn-ghost" type="button" disabled={!writer || pending || !host} onClick={() => void verify()}>
          Verify domain
        </button>
      </div>
    </section>
  );
}
