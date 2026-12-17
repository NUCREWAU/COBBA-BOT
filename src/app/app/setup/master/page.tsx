import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/app/action-form";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import { addMasterField, removeMasterField, renameMasterSection, resetMaster } from "@/lib/forms/actions";
import { loadMaster } from "@/lib/forms/attach";

export const metadata: Metadata = { title: "General form | Cobba Bot" };
export const instant = false;

export default async function MasterFormPage() {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-state">This page is for the team.</p>;
  const writer = canWriteSetup(session.profile.role);
  const sections = await loadMaster(session.supabase, session.profile.tenant_id);
  return (
    <section>
      <p><Link href="/app/setup">Setup</Link></p>
      <h1 className="desk-title">General mobilisation form</h1>
      <p className="form-note">This is the same form for every client. It has no client names and no saved answers. It includes registration with a front and back, references, the medical declaration, the statutory declaration, site access, PPE and travel. On Deploy, Cobba Bot builds one checklist from this form plus the site items on that template, and skips anything already done. Each finished section is filed as its own named PDF. Changes apply to the next deployment.</p>
      {sections.map((section) => (
        <div key={section.key}>
          <h2>{section.title}</h2>
          <ul className="data-list">
            {section.fields.map((field) => (
              <li key={field.key}>
                <span>{field.label}</span>
                <span>{field.kind}{field.required ? " · required" : ""}</span>
                {writer && section.fields.length > 1 ? (
                  <ActionForm action={removeMasterField} submit="Remove" className="inline-form" buttonClass="text-button">
                    <input type="hidden" name="sectionKey" value={section.key} />
                    <input type="hidden" name="fieldKey" value={field.key} />
                  </ActionForm>
                ) : null}
              </li>
            ))}
          </ul>
          {writer ? (
            <>
              <ActionForm action={renameMasterSection} submit="Rename section">
                <input type="hidden" name="sectionKey" value={section.key} />
                <label htmlFor={`title-${section.key}`}>Section title</label>
                <input id={`title-${section.key}`} name="title" required maxLength={80} defaultValue={section.title} />
              </ActionForm>
              <ActionForm action={addMasterField} submit="Add question">
                <input type="hidden" name="sectionKey" value={section.key} />
                <label htmlFor={`label-${section.key}`}>Question</label>
                <input id={`label-${section.key}`} name="label" required maxLength={160} placeholder="Question" />
                <label htmlFor={`kind-${section.key}`}>Answer</label>
                <select id={`kind-${section.key}`} name="kind" defaultValue="text">
                  <option value="text">Text</option>
                  <option value="date">Date</option>
                  <option value="choice">Choice</option>
                  <option value="yesno">Yes or no</option>
                  <option value="signature">Signature</option>
                  <option value="file">Photo or PDF</option>
                  <option value="note">Tick box</option>
                </select>
                <label htmlFor={`options-${section.key}`}>Choices, if needed</label>
                <input id={`options-${section.key}`} name="options" maxLength={400} placeholder="One, Two" />
                <label><input type="checkbox" name="required" defaultChecked /> Required</label>
              </ActionForm>
            </>
          ) : null}
        </div>
      ))}
      {writer ? (
        <form action={resetMaster}>
          <button className="text-button" type="submit">Reset to the built-in form</button>
        </form>
      ) : null}
    </section>
  );
}
