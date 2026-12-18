"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { deleteTemplateItem } from "@/lib/platform/actions";
import { addTemplateItem, duplicateTemplate, savePhoneTemplateItem, saveTemplatePack } from "@/lib/portal/actions";
import type { LibraryTemplate } from "@/lib/portal/library";

function needOf(kind: string) {
  if (kind === "document") return "upload";
  if (kind === "medical" || kind === "background") return "result";
  if (kind === "contract") return "certificate";
  return "form";
}

function needsReview(template: LibraryTemplate) {
  return template.items.length === 0 || template.items.some((item) => item.title === "New item");
}

export function TemplatePhone({
  templates,
  currentId,
  name,
  logo,
  user,
  writer,
}: {
  templates: LibraryTemplate[];
  currentId: string;
  name: string;
  logo: boolean;
  user: string;
  writer: boolean;
}) {
  const current = templates.find((item) => item.id === currentId) ?? null;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "recent" | "review">("all");
  const [open, setOpen] = useState<string[]>([]);
  const [sections, setSections] = useState<string[]>(current?.items[0] ? [current.items[0].section] : []);
  const [editing, setEditing] = useState<LibraryTemplate["items"][number] | null>(null);
  const [packEdit, setPackEdit] = useState(false);
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "CB";
  const userMark = user.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "You";
  const clients = useMemo(() => [...new Set(templates.map((item) => item.client))], [templates]);
  const reviewCount = templates.filter(needsReview).length;
  const visible = templates.filter((item) => {
    const hay = `${item.client} ${item.site} ${item.role}`.toLowerCase();
    if (query && !hay.includes(query.toLowerCase())) return false;
    if (filter === "review") return needsReview(item);
    return true;
  });
  const recentIds = [...templates].sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""))).slice(0, 8).map((item) => item.id);
  const shown = filter === "recent" ? visible.filter((item) => recentIds.includes(item.id)) : visible;
  const grouped = clients
    .map((client) => ({
      client,
      templates: shown.filter((item) => item.client === client),
    }))
    .filter((group) => group.templates.length > 0);

  if (current) {
    const groups: { label: string; order: number; items: LibraryTemplate["items"] }[] = [];
    for (const item of [...current.items].sort((a, b) => a.sectionOrder - b.sectionOrder || a.itemOrder - b.itemOrder)) {
      const last = groups[groups.length - 1];
      if (!last || last.order !== item.sectionOrder || last.label !== item.section) groups.push({ label: item.section, order: item.sectionOrder, items: [item] });
      else last.items.push(item);
    }
    const bot = current.items.filter((item) => item.actor === "bot").length;
    const team = current.items.filter((item) => item.actor === "person").length;
    return (
      <div className="tpl-phone">
        <Link className="tpl-back" href="/app/setup">‹ Templates</Link>
        <p className="tpl-eye">{current.client} · {current.site}</p>
        <h2>{current.role}</h2>
        <div className="tpl-pills">
          <span>{current.items.length} items</span>
          <span>{groups.length} sections</span>
          <span>Bot {bot} · Team {team}</span>
        </div>
        <div className="tpl-pack">
          <span>Mobe Pack to {current.emails[0] || "no email yet"}</span>
          {writer ? <button type="button" onClick={() => setPackEdit((value) => !value)}>Edit</button> : null}
        </div>
        {packEdit ? (
          <form action={saveTemplatePack} className="tpl-pack-edit">
            <input type="hidden" name="templateId" value={current.id} />
            <input className="portal-field" name="emails" defaultValue={current.emails.join(", ")} aria-label="Mobe Pack email" />
            <button className="btn" type="submit">Save</button>
          </form>
        ) : null}
        {groups.map((section, index) => {
          const opened = sections.includes(section.label);
          return (
            <section key={`${section.order}-${section.label}`} className="tpl-section">
              <button type="button" onClick={() => setSections((list) => opened ? list.filter((label) => label !== section.label) : [...list, section.label])}>
                <strong>{index + 1} {section.label}</strong>
                <em>{opened ? "▴" : "▾"}</em>
              </button>
              {opened ? (
                <div>
                  {section.items.map((item) => (
                    <button key={item.id} type="button" className="tpl-item" onClick={() => writer && setEditing(item)}>
                      <span>{item.title}</span>
                      <em className={item.actor === "bot" ? "bot" : "team"}>{item.actor === "bot" ? "Bot" : "Team"}</em>
                    </button>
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
        <div className="tpl-sticky">
          {writer ? (
            <form action={duplicateTemplate}>
              <input type="hidden" name="templateId" value={current.id} />
              <button className="btn-ghost" type="submit">Duplicate</button>
            </form>
          ) : <span />}
          <Link className="btn" href="/app/people">Use for new hire →</Link>
        </div>
        {editing ? (
          <div className="tpl-sheet" role="dialog" aria-label="Edit item">
            <form action={savePhoneTemplateItem}>
              <input type="hidden" name="templateId" value={current.id} />
              <input type="hidden" name="itemId" value={editing.id} />
              <div className="tpl-sheet-head">
                <strong>Edit item</strong>
                <button formAction={deleteTemplateItem} type="submit">Delete</button>
              </div>
              <label>Item name<input className="portal-field" name="title" defaultValue={editing.title} required maxLength={160} /></label>
              <label>Section
                <select className="portal-select" name="section" defaultValue={editing.section}>
                  {groups.map((section) => <option key={section.label} value={section.label}>{section.label}</option>)}
                </select>
              </label>
              <fieldset>
                <legend>Who does it</legend>
                <label><input type="radio" name="actor" value="bot" defaultChecked={editing.actor === "bot"} /> Cobba Bot</label>
                <label><input type="radio" name="actor" value="person" defaultChecked={editing.actor === "person"} /> Your team</label>
              </fieldset>
              <fieldset>
                <legend>What it needs</legend>
                {(["form", "upload", "result", "certificate"] as const).map((need) => (
                  <label key={need}><input type="radio" name="need" value={need} defaultChecked={needOf(editing.kind) === need} /> {need === "form" ? "Form" : need === "upload" ? "Upload" : need === "result" ? "Result" : "Certificate"}</label>
                ))}
              </fieldset>
              <label className="tpl-toggle"><input type="checkbox" name="checkExpiry" defaultChecked={editing.checkExpiry} /> Check expiry date</label>
              <label className="tpl-toggle"><input type="checkbox" name="includeInPack" defaultChecked={editing.includeInPack !== false} /> Include in Mobe Pack</label>
              <label className="tpl-toggle"><input type="checkbox" name="allowNa" defaultChecked={editing.allowNa !== false} /> Can be N/A</label>
              <button className="btn tpl-save" type="submit">Save item</button>
              <button className="btn-ghost" type="button" onClick={() => setEditing(null)}>Close</button>
            </form>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="tpl-phone">
      <header className="tpl-phone-head">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/api/brand/logo" alt="" />
        ) : (
          <span className="portal-logo">{initials}</span>
        )}
        <strong>Templates</strong>
        <span className="avatar">{userMark}</span>
      </header>
      <input className="portal-field" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search client, site or role" aria-label="Search client, site or role" />
      <div className="tpl-filters">
        <button type="button" className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>All {templates.length}</button>
        <button type="button" className={filter === "recent" ? "on" : ""} onClick={() => setFilter("recent")}>Recent</button>
        <button type="button" className={filter === "review" ? "on" : ""} onClick={() => setFilter("review")}>Needs review {reviewCount}</button>
      </div>
      <p className="tpl-count">{shown.length} TEMPLATES · {new Set(shown.map((item) => item.client)).size} CLIENTS</p>
      {writer ? <Link className="tpl-new" href="/app/setup?new=1">+ New template</Link> : null}
      {grouped.length === 0 ? <p className="empty-copy">No templates match that search.</p> : null}
      {grouped.map((group) => {
        const opened = open.includes(group.client);
        return (
          <section key={group.client} className="tpl-client">
            <button type="button" onClick={() => setOpen((list) => opened ? list.filter((item) => item !== group.client) : [...list, group.client])}>
              <strong>{group.client}</strong>
              <em>{group.templates.length}</em>
            </button>
            {opened ? group.templates.map((template) => (
              <Link key={template.id} href={`/app/setup/${template.id}`}>
                <span>{template.site} · {template.role}</span>
                <em>{template.items.length} items ›</em>
              </Link>
            )) : null}
          </section>
        );
      })}
    </div>
  );
}
