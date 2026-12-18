"use client";

import { useActionState, useMemo, useState } from "react";
import { deployHire, type FormState } from "@/lib/portal/actions";
import { maskAuDate } from "@/lib/portal/present";

export type HireTemplate = { id: string; label: string; items: number; sections: number };

const STEPS = [
  ["Texts and emails them their link", "Today, within a minute"],
  ["Chases every form and upload", "Until each item is done"],
  ["Books the medical", "With the medical partner on the template"],
  ["Collects results and certificates", "Files land on the mobilisation"],
  ["Emails both references", "The request goes by email. Notes stay on the file"],
  ["Builds the Mobe Pack", "Zipped and ready. Nothing is emailed until you send it"],
  ["Only pings you when it needs you", "Everything else keeps moving"],
];

export function HireForm({ templates }: { templates: HireTemplate[] }) {
  const [state, action, pending] = useActionState(deployHire, null as FormState);
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? "");
  const [startOn, setStartOn] = useState("");
  const current = useMemo(() => templates.find((item) => item.id === templateId) ?? templates[0], [templateId, templates]);
  return (
    <form action={action} className="hire-grid">
      <div>
        <section className="portal-card pad">
          <p className="kicker">01 // Candidate</p>
          <div className="form-grid">
            <label>First name<input className="portal-field" name="first" required maxLength={80} autoComplete="given-name" /></label>
            <label>Last name<input className="portal-field" name="last" required maxLength={80} autoComplete="family-name" /></label>
            <label className="wide">
              Template · what Cobba Bot will run
              <select className="portal-select template-pick" name="templateId" required value={templateId} onChange={(event) => setTemplateId(event.target.value)}>
                {templates.map((item) => (
                  <option key={item.id} value={item.id}>{item.label} · {item.items} items · {item.sections} sections</option>
                ))}
              </select>
            </label>
            <label>Mobile<input className="portal-field" name="phone" type="tel" maxLength={40} autoComplete="tel" /></label>
            <label>Email<input className="portal-field" name="email" type="email" maxLength={200} autoComplete="email" /></label>
            <label>Start date<input className="portal-field" name="startOn" inputMode="numeric" placeholder="DD/MM/YYYY" autoComplete="off" value={startOn} onChange={(event) => setStartOn(maskAuDate(event.target.value))} /></label>
            <label>Roster<input className="portal-field" name="roster" maxLength={80} placeholder="8 on / 6 off" /></label>
            <label>Pay rate<input className="portal-field" name="pay" maxLength={40} placeholder="$ / hr" /></label>
            <label>Recruiter<input className="portal-field" name="recruiter" maxLength={80} /></label>
          </div>
        </section>
        <section className="portal-card pad">
          <p className="kicker">02 // References</p>
          <div className="refs">
            {[1, 2].map((slot) => (
              <div key={slot} className="portal-card inner">
                <div className="ref-head"><span className="kicker">Reference {slot}</span><span className="chip hot">Cobba Bot will email</span></div>
                <div className="form-grid">
                  <label>Name<input className="portal-field" name={`ref${slot}First`} required maxLength={80} placeholder="First name" /></label>
                  <label>Surname<input className="portal-field" name={`ref${slot}Last`} required maxLength={80} /></label>
                  <label>Company<input className="portal-field" name={`ref${slot}Company`} required maxLength={160} /></label>
                  <label>Position<input className="portal-field" name={`ref${slot}Position`} required maxLength={160} /></label>
                  <label>Mobile<input className="portal-field" name={`ref${slot}Mobile`} type="tel" maxLength={40} /></label>
                  <label>Email<input className="portal-field" name={`ref${slot}Email`} type="email" maxLength={200} /></label>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="portal-card pad">
          <p className="kicker">03 // Notes for Cobba Bot</p>
          <textarea className="portal-field" name="notes" maxLength={500} placeholder='Anything special, e.g. "has their own PPE"' />
        </section>
        {state?.message ? <p className="form-error">{state.message}</p> : null}
      </div>
      <aside className="portal-card pad steps-card">
        <p className="kicker">When you hit deploy</p>
        <h2>Cobba Bot takes it <span className="surname">from here.</span></h2>
        <ol className="steps">
          {STEPS.map(([title, detail], index) => (
            <li key={title}>
              <span className="step-no">{index + 1}</span>
              <span><strong>{title}</strong><em>{detail}</em></span>
            </li>
          ))}
        </ol>
        <p className="kicker">{current ? `${current.items} items · ${current.sections} sections` : "Choose a template"}</p>
      </aside>
      <div className="dock">
        <button className="btn-ghost" name="mode" value="draft" type="submit" disabled={pending}>Save draft</button>
        <button className="btn glow" name="mode" value="deploy" type="submit" disabled={pending || templates.length === 0}>Deploy Cobba Bot →</button>
      </div>
    </form>
  );
}
