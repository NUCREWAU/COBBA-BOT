import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/app/action-form";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import { SignEditor } from "@/components/app/sign-editor";
import { addTemplateQuestion, removeTemplateQuestion } from "@/lib/forms/actions";
import { parseFields } from "@/lib/forms/master";
import { deleteTemplateItem, saveTemplateItem } from "@/lib/platform/actions";
import { attachSignTemplate, uploadSignTemplate } from "@/lib/signing/actions";
import { SIGN_CATEGORIES, parseSignFields, parseSignPages } from "@/lib/signing/types";

export const metadata: Metadata = { title: "Template | Cobba Bot" };
export const instant = false;

export default async function TemplatePage({
  params,
  searchParams,
}: {
  params: Promise<{ templateId: string }>;
  searchParams: Promise<{ sign?: string }>;
}) {
  const { templateId } = await params;
  const query = await searchParams;
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-state">This page is for the team.</p>;
  const template = await session.supabase.from("templates").select("id, name").eq("id", templateId).maybeSingle();
  if (!template.data) notFound();
  const items = await session.supabase
    .from("template_items")
    .select("id, section_label, section_order, item_order, title, actor, kind, requires_document, form_fields")
    .eq("template_id", templateId)
    .order("section_order")
    .order("item_order");
  const writer = canWriteSetup(session.profile.role);
  const library = await session.supabase.from("sign_templates").select("id, name, category").order("name");
  const editing = query.sign
    ? await session.supabase.from("sign_templates").select("id, name, page_dimensions, fields").eq("id", query.sign).maybeSingle()
    : { data: null };
  const editFields = parseSignFields(editing.data?.fields);
  const editPages = parseSignPages(editing.data?.page_dimensions);
  return (
    <section>
      <p><Link href="/app/setup">Setup</Link></p>
      <h1 className="desk-title">{template.data.name}</h1>
      <h2>PDF e-sign</h2>
      <p className="form-note">Upload a contract or letter of offer here. Employment contracts and letters of offer start on stage 1. Site forms and declarations sit on stage 2 with the general form. Saved PDFs can also be reused from E-sign templates.</p>
      {editing.data && writer ? (
        <SignEditor
          id={editing.data.id}
          templateId={templateId}
          name={editing.data.name}
          countLabel={`${editFields.length} auto-detected field${editFields.length === 1 ? "" : "s"} on ${editing.data.name}. Delete any you do not want, then save.`}
          pages={editPages}
          initialFields={editFields}
          pageSrc={(index) => `/api/sign-templates/${editing.data?.id}/page/${index}`}
        />
      ) : null}
      {writer ? (
        <ActionForm action={uploadSignTemplate} submit="Upload PDF into this checklist">
          <input type="hidden" name="templateId" value={templateId} />
          <label htmlFor="pdf-name">Document name</label>
          <input id="pdf-name" name="name" required maxLength={160} placeholder="Employment contract" />
          <label htmlFor="pdf-category">Category</label>
          <select id="pdf-category" name="category" defaultValue="Employment Contract">
            {SIGN_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
          </select>
          <label htmlFor="pdf-stage">Stage</label>
          <select id="pdf-stage" name="stage" defaultValue="1">
            <option value="1">Stage 1, sign before the general form</option>
            <option value="2">Stage 2, with the general form</option>
          </select>
          <label htmlFor="pdf-file">PDF</label>
          <input id="pdf-file" name="file" type="file" accept="application/pdf" required />
        </ActionForm>
      ) : null}
      {writer && (library.data ?? []).length > 0 ? (
        <ActionForm action={attachSignTemplate} submit="Add a saved PDF">
          <input type="hidden" name="templateId" value={templateId} />
          <label htmlFor="saved-pdf">Saved PDF</label>
          <select id="saved-pdf" name="signId" required defaultValue="">
            <option value="" disabled>Choose a PDF</option>
            {(library.data ?? []).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
          </select>
          <label htmlFor="saved-stage">Stage</label>
          <select id="saved-stage" name="stage" defaultValue="1">
            <option value="1">Stage 1, sign before the general form</option>
            <option value="2">Stage 2, with the general form</option>
          </select>
        </ActionForm>
      ) : null}
      <p><Link href="/app/setup/documents">Open the e-sign template library</Link></p>
      <p className="form-note">On Deploy, the general form is added as one link: registration with front and back, references, the medical declaration, the statutory declaration, site access, PPE, travel, and the rest of the general hire form. Anything already done is left off. Items here are only the client or site extras. Sections run in order. Name referee lines Reference 1 and Reference 2. A document line takes a file. A Cobba Bot task with no file finishes on its own.</p>
      {(items.data ?? []).length === 0 ? <p className="empty-state">This template has no checklist yet.</p> : null}
      <ul className="data-list">
        {(items.data ?? []).map((item) => (
          <li key={item.id}>
            <span>{item.section_order}. {item.section_label} · {item.item_order}. {item.title}</span>
            <span>{item.actor === "bot" ? "Cobba Bot" : "A person"} · {item.kind}{item.requires_document ? " · file" : ""}</span>
            {parseFields(item.form_fields).map((field) => (
              <span key={field.key}>{field.label} · {field.kind}</span>
            ))}
            {writer ? (
              <form action={deleteTemplateItem}>
                <input type="hidden" name="templateId" value={templateId} />
                <input type="hidden" name="itemId" value={item.id} />
                <button className="text-button" type="submit">Remove</button>
              </form>
            ) : null}
            {writer ? parseFields(item.form_fields).map((field) => (
              <ActionForm key={field.key} action={removeTemplateQuestion} submit="Remove question" className="inline-form" buttonClass="text-button">
                <input type="hidden" name="templateId" value={templateId} />
                <input type="hidden" name="itemId" value={item.id} />
                <input type="hidden" name="fieldKey" value={field.key} />
              </ActionForm>
            )) : null}
            {writer ? (
              <ActionForm action={addTemplateQuestion} submit="Add a question">
                <input type="hidden" name="templateId" value={templateId} />
                <input type="hidden" name="itemId" value={item.id} />
                <label htmlFor={`q-${item.id}`}>Question for this site</label>
                <input id={`q-${item.id}`} name="label" required maxLength={160} placeholder="Question" />
                <label htmlFor={`k-${item.id}`}>Answer</label>
                <select id={`k-${item.id}`} name="kind" defaultValue="text">
                  <option value="text">Text</option>
                  <option value="date">Date</option>
                  <option value="choice">Choice</option>
                  <option value="yesno">Yes or no</option>
                  <option value="signature">Signature</option>
                  <option value="file">Photo or PDF</option>
                  <option value="note">Tick box</option>
                </select>
                <label htmlFor={`o-${item.id}`}>Choices, if needed</label>
                <input id={`o-${item.id}`} name="options" maxLength={400} placeholder="One, Two" />
                <label><input type="checkbox" name="required" defaultChecked /> Required</label>
              </ActionForm>
            ) : null}
          </li>
        ))}
      </ul>
      {writer ? (
        <ActionForm action={saveTemplateItem} submit="Add checklist item">
          <input type="hidden" name="templateId" value={templateId} />
          <label htmlFor="section">Section</label>
          <input id="section" name="section" required maxLength={80} placeholder="Section" />
          <label htmlFor="sectionOrder">Section order</label>
          <input id="sectionOrder" name="sectionOrder" type="number" min={0} max={99} defaultValue={0} />
          <label htmlFor="title">Checklist item</label>
          <input id="title" name="title" required maxLength={160} placeholder="Checklist item" />
          <label htmlFor="itemOrder">Item order</label>
          <input id="itemOrder" name="itemOrder" type="number" min={0} max={199} defaultValue={0} />
          <label htmlFor="actor">Who does it</label>
          <select id="actor" name="actor" defaultValue="bot">
            <option value="bot">Cobba Bot</option>
            <option value="person">A person</option>
          </select>
          <label htmlFor="kind">Kind</label>
          <select id="kind" name="kind" defaultValue="task">
            <option value="task">Task</option>
            <option value="document">Document</option>
            <option value="medical">Medical</option>
            <option value="background">Background</option>
            <option value="contract">Contract</option>
            <option value="pack">Pack</option>
          </select>
          <label>
            <input type="checkbox" name="requiresDocument" /> File required
          </label>
        </ActionForm>
      ) : null}
    </section>
  );
}
