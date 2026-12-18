"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import type { ReactNode } from "react";
import { ActionForm } from "@/components/app/action-form";
import { deleteTemplateItem, saveClient, saveRole, saveSite, saveTemplate } from "@/lib/platform/actions";
import { attachPdfToItem, uploadPdfToItem } from "@/lib/signing/actions";
import {
  addTemplateItem,
  addTemplateSection,
  duplicateTemplate,
  moveTemplateItem,
  reorderTemplateItems,
  saveTemplateBundle,
  setTemplateNeed,
  setTemplateOwner,
} from "@/lib/portal/actions";
import type { LibraryOption, LibraryTemplate } from "@/lib/portal/library";
import { TemplatePhone } from "./template-phone";

function needOf(kind: string) {
  if (kind === "document") return "upload";
  if (kind === "medical" || kind === "background") return "result";
  if (kind === "contract") return "certificate";
  return "form";
}

function needLabel(kind: string) {
  if (kind === "document") return "Upload";
  if (kind === "medical" || kind === "background") return "Result file";
  if (kind === "contract") return "Certificate";
  return "Form";
}

export function TemplateStudio({
  templates,
  currentId,
  clients,
  sites,
  roles,
  pdfs,
  writer,
  creating,
  editor,
  name,
  logo,
  user,
}: {
  templates: LibraryTemplate[];
  currentId: string;
  clients: LibraryOption[];
  sites: LibraryOption[];
  roles: LibraryOption[];
  pdfs: LibraryOption[];
  writer: boolean;
  creating: boolean;
  editor?: ReactNode;
  name: string;
  logo: boolean;
  user: string;
}) {
  const router = useRouter();
  const [, start] = useTransition();
  const current = templates.find((item) => item.id === currentId) ?? null;
  const [openClients, setOpenClients] = useState<string[]>(current ? [current.clientId] : clients.slice(0, 1).map((item) => item.id));
  const [openSites, setOpenSites] = useState<string[]>(current ? [`${current.clientId}:${current.siteId}`] : []);
  const [openSections, setOpenSections] = useState<string[]>(current ? [current.items[0]?.section ?? ""] : []);
  const [dragId, setDragId] = useState("");
  const [clientId, setClientId] = useState(current?.clientId ?? "");
  const [siteId, setSiteId] = useState(current?.siteId ?? "");
  const [roleId, setRoleId] = useState(current?.roleId ?? "");
  const [emails, setEmails] = useState(current?.emails.join(", ") ?? "");
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState("");
  useEffect(() => {
    setClientId(current?.clientId ?? "");
    setSiteId(current?.siteId ?? "");
    setRoleId(current?.roleId ?? "");
    setEmails(current?.emails.join(", ") ?? "");
    setTitles({});
    setEditing("");
  }, [current?.id, current?.clientId, current?.siteId, current?.roleId, current?.emails]);
  const tree = useMemo(() => {
    return clients
      .map((client) => {
        const clientSites = sites.filter((site) => site.client_id === client.id);
        return {
          client,
          sites: clientSites.map((site) => ({
            site,
            positions: templates.filter((item) => item.clientId === client.id && item.siteId === site.id),
          })),
        };
      })
      .filter((branch) => branch.sites.length > 0 || templates.some((item) => item.clientId === branch.client.id));
  }, [clients, sites, templates]);
  const sections = useMemo(() => {
    if (!current) return [];
    const groups: { label: string; order: number; items: LibraryTemplate["items"] }[] = [];
    for (const item of [...current.items].sort((a, b) => a.sectionOrder - b.sectionOrder || a.itemOrder - b.itemOrder)) {
      const last = groups[groups.length - 1];
      if (!last || last.order !== item.sectionOrder || last.label !== item.section) groups.push({ label: item.section, order: item.sectionOrder, items: [item] });
      else last.items.push(item);
    }
    return groups;
  }, [current]);
  const bot = current?.items.filter((item) => item.actor === "bot").length ?? 0;
  const team = current?.items.filter((item) => item.actor === "person").length ?? 0;
  const pdfName = new Map(pdfs.map((pdf) => [pdf.id, pdf.name]));
  const dirty = Boolean(
    current && (
      clientId !== current.clientId
      || siteId !== current.siteId
      || roleId !== current.roleId
      || emails !== current.emails.join(", ")
      || current.items.some((item) => titles[item.id] !== undefined && titles[item.id] !== item.title)
    ),
  );

  function go(template: LibraryTemplate) {
    router.push(`/app/setup/${template.id}`);
  }

  function drop(sectionItems: LibraryTemplate["items"], targetId: string) {
    if (!current || !dragId || dragId === targetId) return;
    const ids = sectionItems.map((item) => item.id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;
    const next = [...ids];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    const form = new FormData();
    form.set("templateId", current.id);
    form.set("ids", next.join(","));
    start(() => {
      void reorderTemplateItems(form);
    });
  }

  return (
    <div className={creating ? "tpl-creating" : undefined}>
    <TemplatePhone templates={templates} currentId={currentId} name={name} logo={logo} user={user} writer={writer} />
    <div className="template-layout tpl-desk">
      <aside className="tree">
        <p className="kicker">Your templates · {templates.length}</p>
        {tree.length === 0 ? <p className="empty-copy">No templates yet. Add a client, site and position.</p> : null}
        {tree.map((branch) => (
          <div key={branch.client.id}>
            <button type="button" onClick={() => setOpenClients((list) => list.includes(branch.client.id) ? list.filter((id) => id !== branch.client.id) : [...list, branch.client.id])}>
              <span>{openClients.includes(branch.client.id) ? "▾" : "▸"} {branch.client.name}</span>
            </button>
            {openClients.includes(branch.client.id) ? branch.sites.map(({ site, positions }) => {
              const key = `${branch.client.id}:${site.id}`;
              return (
                <div key={site.id} className="tree-site">
                  <button type="button" onClick={() => setOpenSites((list) => list.includes(key) ? list.filter((id) => id !== key) : [...list, key])}>
                    <span>{openSites.includes(key) ? "▾" : "▸"} {site.name}</span>
                  </button>
                  {openSites.includes(key) ? positions.map((position) => (
                    <Link key={position.id} className={position.id === currentId ? "on" : ""} href={`/app/setup/${position.id}`}>
                      <span>{position.role}</span>
                      <em>{position.items.length}</em>
                    </Link>
                  )) : null}
                </div>
              );
            }) : null}
          </div>
        ))}
      </aside>
      <div>
        {creating ? (
          <section className="portal-card pad">
            <p className="kicker">New template</p>
            <div className="form-grid">
              <ActionForm action={saveClient} submit="Add client" className="portal-inline" buttonClass="btn">
                <label>Client<input className="portal-field" name="name" required maxLength={160} /></label>
              </ActionForm>
              <ActionForm action={saveSite} submit="Add site" className="portal-inline" buttonClass="btn">
                <label>Client
                  <select className="portal-select" name="clientId" required defaultValue="">
                    <option value="" disabled>Choose</option>
                    {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
                  </select>
                </label>
                <label>Site<input className="portal-field" name="name" required maxLength={160} /></label>
              </ActionForm>
              <ActionForm action={saveRole} submit="Add position" className="portal-inline" buttonClass="btn">
                <label>Position<input className="portal-field" name="name" required maxLength={160} /></label>
              </ActionForm>
            </div>
            <ActionForm action={saveTemplate} submit="Save template" className="portal-inline" buttonClass="btn">
              <label>Name<input className="portal-field" name="name" required maxLength={160} /></label>
              <label>Client
                <select className="portal-select" name="clientId" required defaultValue="">
                  <option value="" disabled>Choose</option>
                  {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
                </select>
              </label>
              <label>Site
                <select className="portal-select" name="siteId" required defaultValue="">
                  <option value="" disabled>Choose</option>
                  {sites.map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}
                </select>
              </label>
              <label>Position
                <select className="portal-select" name="roleId" required defaultValue="">
                  <option value="" disabled>Choose</option>
                  {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                </select>
              </label>
            </ActionForm>
          </section>
        ) : null}
        {!current ? <p className="empty-copy">Choose a position in the tree, or add a template.</p> : (
          <>
            <form id="template-save" action={saveTemplateBundle} className="target-row">
              <input type="hidden" name="templateId" value={current.id} />
              <label>Client
                <select className="portal-select" name="clientId" value={clientId} onChange={(event) => { setClientId(event.target.value); setSiteId(""); }}>{clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}</select>
              </label>
              <label>Site
                <select className="portal-select" name="siteId" value={siteId} onChange={(event) => setSiteId(event.target.value)}>
                  <option value="" disabled>Choose a site</option>
                  {sites.filter((site) => site.client_id === clientId).map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}
                </select>
              </label>
              <label>Position
                <select className="portal-select" name="roleId" value={roleId} onChange={(event) => setRoleId(event.target.value)}>{roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select>
              </label>
              {dirty ? <span className="chip needs">Unsaved</span> : null}
            </form>
            <div className="chips summary-chips">
              <span className="chip hot">{current.items.length} items</span>
              <span className="chip">{sections.length} sections</span>
              <span className="chip">Cobba Bot runs {bot} · your team {team}</span>
            </div>
            <div className="pack-row">
              <label>Mobe Pack goes to
                <input className="portal-field" name="emails" form="template-save" value={emails} placeholder="name@company.com.au" onChange={(event) => setEmails(event.target.value)} />
              </label>
            </div>
            {editor}
            {sections.map((section) => {
              const opened = openSections.includes(section.label);
              return (
                <section key={`${section.order}-${section.label}`} className={`portal-card section-card ${opened ? "open" : ""}`}>
                  <button type="button" className="section-toggle" onClick={() => setOpenSections((list) => opened ? list.filter((label) => label !== section.label) : [...list, section.label])}>
                    <span className="sec-mark">{section.order + 1}</span>
                    <strong>{section.label}</strong>
                    <em>{section.items.length} items {opened ? "▴" : "▾"}</em>
                  </button>
                  {opened ? (
                    <div>
                      {section.items.map((item) => (
                        <div
                          key={item.id}
                          className={`item-line ${item.enabled ? "" : "is-off"}`}
                          draggable={writer}
                          onDragStart={() => setDragId(item.id)}
                          onDragOver={(event) => event.preventDefault()}
                          onDrop={() => drop(section.items, item.id)}
                        >
                          <span className="handle" aria-hidden="true">⋮⋮</span>
                          {editing === item.id ? (
                            <input
                              className="portal-field title-field"
                              aria-label="Item name"
                              value={titles[item.id] ?? item.title}
                              autoFocus
                              onChange={(event) => setTitles((list) => ({ ...list, [item.id]: event.target.value }))}
                              onBlur={() => setEditing("")}
                            />
                          ) : (
                            <button type="button" className="item-name" onClick={() => writer && setEditing(item.id)}>{titles[item.id] ?? item.title}</button>
                          )}
                          <input type="hidden" form="template-save" name={`title:${item.id}`} value={titles[item.id] ?? item.title} />
                          <form action={setTemplateOwner}>
                            <input type="hidden" name="templateId" value={current.id} />
                            <input type="hidden" name="itemId" value={item.id} />
                            <input type="hidden" name="actor" value={item.actor === "bot" ? "person" : "bot"} />
                            <button className={item.actor === "bot" ? "owner bot" : "owner team"} type="submit" disabled={!writer}>{item.actor === "bot" ? "Cobba Bot" : "Your team"}</button>
                          </form>
                          <form action={setTemplateNeed}>
                            <input type="hidden" name="templateId" value={current.id} />
                            <input type="hidden" name="itemId" value={item.id} />
                            <select className="portal-select" name="need" defaultValue={needOf(item.kind)} aria-label="What it needs" disabled={!writer} onChange={(event) => event.currentTarget.form?.requestSubmit()}>
                              <option value="form">Form</option>
                              <option value="upload">Upload</option>
                              <option value="result">Result file</option>
                              <option value="certificate">Certificate</option>
                            </select>
                            <span className="sr">{needLabel(item.kind)}</span>
                          </form>
                          <details className="pdf-pop">
                            <summary>{item.signId ? `PDF · ${pdfName.get(item.signId) ?? "Attached"}` : "PDF"}</summary>
                            {writer ? (
                              <div className="pdf-forms">
                                <ActionForm action={uploadPdfToItem} submit="Upload PDF" className="portal-inline" buttonClass="btn-ghost">
                                  <input type="hidden" name="templateId" value={current.id} />
                                  <input type="hidden" name="itemId" value={item.id} />
                                  <input name="file" type="file" accept="application/pdf" required aria-label={`PDF for ${item.title}`} />
                                </ActionForm>
                                {pdfs.length > 0 ? (
                                  <ActionForm action={attachPdfToItem} submit="Attach saved PDF" className="portal-inline" buttonClass="btn-ghost">
                                    <input type="hidden" name="templateId" value={current.id} />
                                    <input type="hidden" name="itemId" value={item.id} />
                                    <select className="portal-select" name="signId" required defaultValue={item.signId ?? ""}>
                                      <option value="" disabled>Saved PDF</option>
                                      {pdfs.map((pdf) => <option key={pdf.id} value={pdf.id}>{pdf.name}</option>)}
                                    </select>
                                  </ActionForm>
                                ) : null}
                                <Link href="/app/setup/documents">E-sign library</Link>
                              </div>
                            ) : null}
                          </details>
                          <form action={moveTemplateItem} className="nudge">
                            <input type="hidden" name="templateId" value={current.id} />
                            <input type="hidden" name="itemId" value={item.id} />
                            <button name="direction" value="up" type="submit" aria-label="Move up" disabled={!writer}>↑</button>
                            <button name="direction" value="down" type="submit" aria-label="Move down" disabled={!writer}>↓</button>
                          </form>
                          <form action={deleteTemplateItem}>
                            <input type="hidden" name="templateId" value={current.id} />
                            <input type="hidden" name="itemId" value={item.id} />
                            <button className="icon-x" type="submit" aria-label={`Delete ${item.title}`} disabled={!writer}>×</button>
                          </form>
                        </div>
                      ))}
                      {writer ? (
                        <form action={addTemplateItem}>
                          <input type="hidden" name="templateId" value={current.id} />
                          <input type="hidden" name="section" value={section.label} />
                          <input type="hidden" name="sectionOrder" value={section.order} />
                          <button className="text-add" type="submit">+ Add item</button>
                        </form>
                      ) : null}
                    </div>
                  ) : null}
                </section>
              );
            })}
            <div className="template-actions">
              {writer ? (
                <form action={addTemplateSection} className="add-section">
                  <input type="hidden" name="templateId" value={current.id} />
                  <input className="portal-field" name="section" placeholder="New section" maxLength={80} required />
                  <button className="btn-ghost" type="submit">+ Add section</button>
                </form>
              ) : null}
              {writer ? (
                <form action={duplicateTemplate}>
                  <input type="hidden" name="templateId" value={current.id} />
                  <button className="btn-ghost" type="submit">Duplicate</button>
                </form>
              ) : null}
              {writer ? <button className="btn" type="submit" form="template-save">Save template</button> : null}
            </div>
          </>
        )}
      </div>
    </div>
    </div>
  );
}
