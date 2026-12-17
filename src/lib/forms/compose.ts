import type { RefereeInput } from "@/lib/references/people";
import { parseRefereeRows } from "@/lib/references/people";
import { referenceSlot } from "@/lib/references/copy";
import type { FormField, FormSection } from "./master";

export type LiveItem = {
  id: string;
  title: string;
  status: string;
  kind: string;
  masterKey: string | null;
  formFields: FormField[];
  takesFile: boolean;
};

export type ShownSection = FormSection & {
  itemId: string | null;
  extra: boolean;
};

export type PlannedItem = {
  masterKey: string;
  title: string;
  sectionLabel: string;
  sectionOrder: number;
  itemOrder: number;
  kind: string;
  requiresDocument: boolean;
  actor: "person";
};

export type ClaimedItem = {
  id: string;
  masterKey: string;
  requiresDocument: boolean;
  actor: "person" | null;
};

export function normalTitle(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function masterPlan(
  sections: FormSection[],
  existing: { id: string; title: string; masterKey: string | null; kind: string }[],
): { insert: PlannedItem[]; claim: ClaimedItem[] } {
  const insert: PlannedItem[] = [];
  const claim: ClaimedItem[] = [];
  const used = new Set<string>();
  const open = () => existing.filter((item) => item.kind !== "pack" && !used.has(item.id));

  function claimMatch(match: { id: string } | undefined, masterKey: string, requiresDocument: boolean, actor: "person" | null) {
    if (!match) return false;
    used.add(match.id);
    claim.push({ id: match.id, masterKey, requiresDocument, actor });
    return true;
  }

  sections.forEach((section, index) => {
    const rows = open();
    const match = rows.find((item) => item.masterKey === section.key) ?? rows.find((item) => !item.masterKey && normalTitle(item.title) === normalTitle(section.title));
    if (claimMatch(match, section.key, true, "person")) return;
    insert.push({
      masterKey: section.key,
      title: section.title,
      sectionLabel: section.key === "references" ? "References" : "General",
      sectionOrder: section.key === "references" ? 1 : 0,
      itemOrder: index,
      kind: section.itemKind,
      requiresDocument: true,
      actor: "person",
    });
  });

  [
    { key: "reference_1", title: "Reference 1", slot: 1, order: 1 },
    { key: "reference_2", title: "Reference 2", slot: 2, order: 2 },
  ].forEach((ref) => {
    const rows = open();
    const match = rows.find((item) => item.masterKey === ref.key) ?? rows.find((item) => referenceSlot(item.title) === ref.slot || normalTitle(item.title) === normalTitle(ref.title));
    if (claimMatch(match, ref.key, false, null)) return;
    insert.push({
      masterKey: ref.key,
      title: ref.title,
      sectionLabel: "References",
      sectionOrder: 1,
      itemOrder: ref.order,
      kind: "task",
      requiresDocument: false,
      actor: "person",
    });
  });

  return { insert, claim };
}

function siteFields(item: LiveItem): FormField[] {
  const fields = [...item.formFields];
  if (item.takesFile && !fields.some((field) => field.kind === "file")) {
    fields.push(
      { key: "front", label: "Front", kind: "file", required: true },
      { key: "back", label: "Back, if it is a separate photo", kind: "file", required: false },
    );
  }
  return fields;
}

export function candidateSections(input: { master: FormSection[]; items: LiveItem[]; refereeCount: number }): ShownSection[] {
  const shown: ShownSection[] = [];
  const used = new Set<string>();
  for (const section of input.master) {
    const item = input.items.find((row) => row.masterKey === section.key) ?? input.items.find((row) => !row.masterKey && normalTitle(row.title) === normalTitle(section.title));
    if (item) used.add(item.id);
    if (section.key === "references") {
      if (input.refereeCount >= 2 || item?.status === "done") continue;
      shown.push({ ...section, itemId: item?.id ?? null, extra: false });
      continue;
    }
    if (item?.status === "done") continue;
    const extra = (item?.formFields ?? []).filter((field) => !section.fields.some((base) => base.key === field.key));
    shown.push({ ...section, fields: [...section.fields, ...extra], itemId: item?.id ?? null, extra: false });
  }
  for (const item of input.items) {
    if (used.has(item.id) || item.masterKey || item.status === "done" || item.kind === "pack" || referenceSlot(item.title)) continue;
    if (input.master.some((section) => normalTitle(section.title) === normalTitle(item.title))) continue;
    const fields = siteFields(item);
    if (fields.length === 0) continue;
    const itemKind = item.kind === "document" ? "document" : "task";
    shown.push({ key: `site_${item.id}`, title: item.title, itemKind, fields, itemId: item.id, extra: true });
  }
  return shown;
}

export type AnswerLine = { label: string; value: string };

export type ReadAnswers =
  | { ok: true; lines: AnswerLine[]; fileKeys: string[]; classCode: string; referees: RefereeInput[] }
  | { ok: false; empty: boolean; message: string };

function clean(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, 400);
}

function slotStarted(values: Record<string, string>, files: Set<string>, slot: number) {
  return ["name", "expiry", "front", "back"].some((part) => {
    const key = `t${slot}_${part}`;
    return files.has(key) || clean(values[key] ?? "").length > 0;
  });
}

export function readAnswers(section: FormSection, values: Record<string, string>, files: Set<string>): ReadAnswers {
  const lines: AnswerLine[] = [];
  const fileKeys: string[] = [];
  let any = files.size > 0;
  if (section.key === "references") {
    const referees = [1, 2].map((slot) => ({
      firstName: clean(values[`r${slot}_first`] ?? ""),
      surname: clean(values[`r${slot}_surname`] ?? ""),
      company: clean(values[`r${slot}_company`] ?? ""),
      position: clean(values[`r${slot}_position`] ?? ""),
      email: clean(values[`r${slot}_email`] ?? ""),
      mobile: clean(values[`r${slot}_mobile`] ?? ""),
    }));
    const parsed = parseRefereeRows(referees);
    if (!parsed.ok) {
      const empty = referees.every((row) => !row.firstName && !row.surname && !row.company && !row.position && !row.email && !row.mobile);
      return { ok: false, empty, message: parsed.message };
    }
    if (parsed.rows.some((row) => !row.email)) return { ok: false, empty: false, message: "Each referee needs an email." };
    for (const row of parsed.rows) {
      lines.push({ label: "Referee", value: `${row.firstName} ${row.surname}, ${row.position}, ${row.company}` });
    }
    return { ok: true, lines, fileKeys, classCode: "", referees: parsed.rows };
  }

  for (const field of section.fields) {
    if (field.kind === "file") {
      if (files.has(field.key)) {
        fileKeys.push(field.key);
        any = true;
      }
      continue;
    }
    const value = clean(values[field.key] ?? "");
    if (value) any = true;
  }

  if (section.key === "tickets" && section.fields.some((field) => field.key === "t1_name")) {
    for (let slot = 1; slot <= 3; slot += 1) {
      const started = slotStarted(values, files, slot);
      if (slot > 1 && !started) continue;
      const name = clean(values[`t${slot}_name`] ?? "");
      const expiry = clean(values[`t${slot}_expiry`] ?? "");
      if (!name || !expiry || !files.has(`t${slot}_front`)) {
        return { ok: false, empty: !any, message: `Add the name, expiry and front of ticket ${slot}.` };
      }
      lines.push({ label: `Ticket ${slot}`, value: `${name}, expires ${expiry}` });
      fileKeys.push(`t${slot}_front`);
      if (files.has(`t${slot}_back`)) fileKeys.push(`t${slot}_back`);
    }
    return { ok: true, lines, fileKeys: [...new Set(fileKeys)], classCode: "", referees: [] };
  }

  for (const field of section.fields) {
    if (field.kind === "file") {
      if (field.required && !files.has(field.key)) return { ok: false, empty: !any, message: `Add the ${field.label.toLowerCase()} for ${section.title}.` };
      continue;
    }
    const raw = clean(values[field.key] ?? "");
    let needed = field.required || (field.whenYes ? values[field.whenYes] === "Yes" : false);
    if (section.key === "super" && field.key === "fund" && values.choice === "My existing fund") needed = true;
    if (section.key === "super" && values.choice === "My employer's default fund" && field.key !== "choice") needed = false;
    if (needed && !raw) return { ok: false, empty: !any, message: `Finish ${section.title}.` };
    if (field.kind === "yesno" && raw && raw !== "Yes" && raw !== "No") return { ok: false, empty: false, message: `Finish ${section.title}.` };
    if (field.kind === "choice" && raw && field.options && !field.options.includes(raw)) return { ok: false, empty: false, message: `Finish ${section.title}.` };
    if (field.kind === "note" && needed && raw !== "Yes") return { ok: false, empty: !any, message: `Finish ${section.title}.` };
    if (raw && field.key === "bsb" && !/^\d{6}$/.test(raw)) return { ok: false, empty: false, message: "A BSB is 6 digits." };
    if (raw && field.key === "postcode" && !/^\d{4}$/.test(raw)) return { ok: false, empty: false, message: "A postcode is 4 digits." };
    if (!raw) continue;
    if (section.key === "tfn" && field.key === "tfn" && values.quote !== "I am quoting my tax file number") continue;
    if (section.key === "tfn" && field.key === "tfn" && !/^\d{8,9}$/.test(raw)) return { ok: false, empty: false, message: "A tax file number is 8 or 9 digits." };
    lines.push({ label: field.label, value: field.kind === "note" ? "Yes" : raw });
  }

  const classCode = section.key === "licence" ? clean(values.class ?? "").replace(/[^A-Za-z0-9-]/g, "").slice(0, 8) : "";
  return { ok: true, lines, fileKeys, classCode, referees: [] };
}
