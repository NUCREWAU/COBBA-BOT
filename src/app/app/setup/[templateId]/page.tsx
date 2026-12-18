import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/app/action-form";
import { TemplateSwitcher } from "@/components/app/template-switcher";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import { SignEditor } from "@/components/app/sign-editor";
import { addTemplateQuestion, removeTemplateQuestion } from "@/lib/forms/actions";
import { parseFields } from "@/lib/forms/master";
import { confirmSavedTemplate, deleteTemplateItem, renameTemplate, saveSectionAutomation, saveTemplateItem, toggleTemplateItem } from "@/lib/platform/actions";
import { attachPdfToItem, attachSignTemplate, uploadPdfToItem, uploadSignTemplate } from "@/lib/signing/actions";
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
  const template = await session.supabase.from("templates").select("id, name, clients(name), sites(name), roles(name)").eq("id", templateId).maybeSingle();
  if (!template.data) notFound();
  const place = template.data as { name: string; clients: { name: string } | { name: string }[] | null; sites: { name: string } | { name: string }[] | null; roles: { name: string } | { name: string }[] | null };
  const label = (value: { name: string } | { name: string }[] | null) => (Array.isArray(value) ? value[0]?.name : value?.name) || "";
  const items = await session.supabase
    .from("template_items")
    .select("id, section_label, section_order, item_order, title, actor, kind, requires_document, form_fields, enabled, sign_template_id")
    .eq("template_id", templateId)
    .order("section_order")
    .order("item_order");
  const writer = canWriteSetup(session.profile.role);
  const switches = await session.supabase
    .from("template_section_automation")
    .select("section_order, section_label, automate")
    .eq("template_id", templateId);
  const automated = new Map((switches.data ?? []).map((row) => [`${row.section_order}|${row.section_label}`, row.automate !== false]));
  const sections = [...new Map((items.data ?? []).map((item) => [`${item.section_order}|${item.section_label}`, item])).values()];
  const library = await session.supabase.from("sign_templates").select("id, name, category").order("name");
  const pdfNames = new Map((library.data ?? []).map((row) => [row.id, row.name]));
  const savedTemplates = await session.supabase.from("templates").select("id, name").order("name");
  const editing = query.sign
    ? await session.supabase.from("sign_templates").select("id, name, page_dimensions, fields").eq("id", query.sign).maybeSingle()
    : { data: null };
  const editFields = parseSignFields(editing.data?.fields);
  const editPages = parseSignPages(editing.data?.page_dimensions);
  return (
    <section>
      <p><Link href="/app/setup">Template Library</Link></p>
      <TemplateSwitcher templates={(savedTemplates.data ?? []).map((row) => ({ id: row.id, name: row.name }))} currentId={templateId} />
      <p className="sheet-kicker">{[label(place.clients), label(place.sites), label(place.roles)].filter(Boolean).join(" · ")}</p>
      <h1 className="desk-title">{template.data.name}</h1>
      {writer ? (
        <ActionForm action={renameTemplate} submit="Save name">
          <input type="hidden" name="templateId" value={templateId} />
          <label htmlFor="template-rename">Template name</label>
          <input id="template-rename" name="name" required maxLength={160} defaultValue={template.data.name} />
        </ActionForm>
      ) : null}
      <h2>Upload forms</h2>
      <p className="form-note">Upload the blank employment contracts, site forms and other documents for this checklist. Employment contracts and letters of offer start on stage 1. Site forms and declarations sit on stage 2. Saved PDFs can also be reused from E-sign templates.</p>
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
      <p className="form-note">Deploy uses this checklist as written, in section and item order. The general form is not added in front of it or after it. Name referee lines Reference 1 and Reference 2. A document line takes a file. A Cobba Bot task with no file finishes on its own.</p>
      {(items.data ?? []).length === 0 ? <p className="empty-state">This template has no checklist yet.</p> : null}
      {sections.length > 0 ? (
        <div className="section-switches">
          <h2>Section automation</h2>
          <p className="form-note">Turn a section off when a person should run it. The checklist stays in the same order. Automation stays on until you switch it off.</p>
          {sections.map((section) => {
            const key = `${section.section_order}|${section.section_label}`;
            const on = automated.get(key) !== false;
            return (
              <form key={key} action={saveSectionAutomation} className="section-switch">
                <input type="hidden" name="templateId" value={templateId} />
                <input type="hidden" name="sectionOrder" value={section.section_order} />
                <input type="hidden" name="sectionLabel" value={section.section_label} />
                <span>{section.section_order}. {section.section_label}</span>
                <label>
                  <input type="checkbox" name="automate" defaultChecked={on} /> Auto-chase / Automate this section
                </label>
                {writer ? <button className="text-button" type="submit">Save</button> : null}
              </form>
            );
          })}
        </div>
      ) : null}
      <ul className="data-list">
        {(items.data ?? []).map((item) => (
          <li key={item.id} className={item.enabled === false ? "is-off" : ""}>
            <span>{item.section_order}. {item.section_label} · {item.item_order}. {item.title}</span>
            <span>{item.actor === "bot" ? "Cobba Bot" : "A person"} · {item.kind}{item.requires_document ? " · file" : ""}{item.enabled === false ? " · Off" : " · On"}</span>
            {item.sign_template_id ? (
              <span className="pdf-attach">
                <b>PDF attached</b>
                <span>{pdfNames.get(item.sign_template_id) || "Attached PDF"}</span>
                {/* Preview of the attached sign template, first page. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/sign-templates/${item.sign_template_id}/page/0`} alt={pdfNames.get(item.sign_template_id) || "Attached PDF"} />
                <a href={`/api/sign-templates/${item.sign_template_id}/file`}>Download PDF</a>
                <Link href={`/app/setup/${templateId}?sign=${item.sign_template_id}`}>Preview fields</Link>
              </span>
            ) : (
              <span className="pdf-attach is-empty">No PDF attached</span>
            )}
            {writer ? (
              <ActionForm action={uploadPdfToItem} submit="Upload PDF to this item">
                <input type="hidden" name="templateId" value={templateId} />
                <input type="hidden" name="itemId" value={item.id} />
                <label htmlFor={`pdf-${item.id}`}>PDF for this item</label>
                <input id={`pdf-${item.id}`} name="file" type="file" accept="application/pdf" required />
              </ActionForm>
            ) : null}
            {writer && (library.data ?? []).length > 0 ? (
              <ActionForm action={attachPdfToItem} submit="Attach saved PDF">
                <input type="hidden" name="templateId" value={templateId} />
                <input type="hidden" name="itemId" value={item.id} />
                <label htmlFor={`saved-${item.id}`}>Saved PDF</label>
                <select id={`saved-${item.id}`} name="signId" required defaultValue={item.sign_template_id ?? ""}>
                  <option value="" disabled>Choose a PDF</option>
                  {(library.data ?? []).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
                </select>
              </ActionForm>
            ) : null}
            {writer ? (
              <form action={toggleTemplateItem}>
                <input type="hidden" name="templateId" value={templateId} />
                <input type="hidden" name="itemId" value={item.id} />
                <button className={item.enabled === false ? "item-toggle is-off" : "item-toggle"} type="submit">
                  {item.enabled === false ? "Off" : "On"}
                </button>
              </form>
            ) : null}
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
      {writer ? (
        <form action={confirmSavedTemplate} className="desk-form">
          <input type="hidden" name="templateId" value={templateId} />
          <p className="form-note">Save stores this Client, Site and Role checklist as a selectable template.</p>
          <button className="desk-button" type="submit">Save</button>
        </form>
      ) : null}
    </section>
  );
}
