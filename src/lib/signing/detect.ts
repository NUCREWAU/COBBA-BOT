import { randomBytes } from "node:crypto";
import type { SignField, SignKind, SignMap, SignPage } from "./types";

type Line = { text: string; x: number; y: number; w: number; h: number };

type Widget = {
  getFieldType(): string;
  isCheckbox(): boolean;
  isRadioButton(): boolean;
  isText(): boolean;
  getLabel(): string;
  getRect(): number[];
};

type PdfPage = {
  getBounds(): number[];
  toStructuredText(mode?: string): { asJSON(): string };
  getWidgets(): Widget[];
};

export type DetectedPdf = {
  pageCount: number;
  pages: SignPage[];
  fields: SignField[];
};

const RULES: { test: RegExp; kind: SignKind; map: SignMap; label: string }[] = [
  { test: /\b(date of birth|d\.?o\.?b\.?)\b/i, kind: "date", map: "dob", label: "Date of birth" },
  { test: /\bstart date\b/i, kind: "date", map: "start_date", label: "Start date" },
  { test: /\b(date signed|signed on)\b/i, kind: "date", map: "today", label: "Date signed" },
  { test: /\bdate\b/i, kind: "date", map: "today", label: "Date" },
  { test: /\binitials?\b/i, kind: "initials", map: "", label: "Initials" },
  { test: /\b(sign here|signature|signed by|signed)\b/i, kind: "signature", map: "", label: "Signature" },
  { test: /\b(print name|full name|employee name)\b/i, kind: "name", map: "full_name", label: "Full name" },
  { test: /\bemail\b/i, kind: "text", map: "email", label: "Email" },
  { test: /\b(mobile|phone)\b/i, kind: "text", map: "mobile", label: "Mobile" },
  { test: /\baddress\b/i, kind: "text", map: "address", label: "Address" },
  { test: /\b(tfn|tax file)\b/i, kind: "text", map: "", label: "TFN" },
  { test: /\bbsb\b/i, kind: "text", map: "", label: "BSB" },
  { test: /\baccount\b/i, kind: "text", map: "", label: "Account" },
  { test: /\b(position|role)\b/i, kind: "text", map: "role", label: "Role" },
];

function fieldId() {
  return `f${randomBytes(4).toString("hex")}`;
}

function overlaps(a: Pick<SignField, "x" | "y" | "w" | "h">, b: Pick<SignField, "x" | "y" | "w" | "h">) {
  const width = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (width <= 0 || height <= 0) return false;
  return width * height > Math.min(a.w * a.h, b.w * b.h) * 0.35;
}

function fromName(name: string): { kind: SignKind; map: SignMap; label: string } {
  const rule = RULES.find((item) => item.test.test(name.replace(/[_-]+/g, " ")));
  if (rule) return { kind: rule.kind, map: rule.map, label: rule.label };
  const label = name.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return { kind: "text", map: "", label: label || "Text" };
}

function placeBeside(line: Line, page: SignPage, kind: SignKind): Pick<SignField, "x" | "y" | "w" | "h"> {
  const wide = kind === "signature" ? 180 : kind === "initials" ? 72 : 170;
  const tall = kind === "signature" ? 36 : kind === "initials" ? 28 : 18;
  const right = line.x + line.w + 10;
  if (right + wide < page.width - 28) {
    return { x: right, y: Math.max(8, line.y - (tall - line.h) / 2), w: wide, h: tall };
  }
  const below = line.y + line.h + 6;
  return { x: line.x, y: Math.min(below, page.height - tall - 8), w: Math.min(wide, page.width - line.x - 28), h: tall };
}

function linesFrom(raw: string): Line[] {
  let parsed: { blocks?: { type?: string; lines?: { text?: string; bbox?: { x?: number; y?: number; w?: number; h?: number } }[] }[] };
  try {
    parsed = JSON.parse(raw) as typeof parsed;
  } catch {
    return [];
  }
  const lines: Line[] = [];
  for (const block of parsed.blocks ?? []) {
    if (block.type !== "text") continue;
    for (const line of block.lines ?? []) {
      const text = (line.text ?? "").replace(/\s+/g, " ").trim();
      const box = line.bbox;
      if (!text || !box) continue;
      lines.push({ text, x: Number(box.x) || 0, y: Number(box.y) || 0, w: Number(box.w) || 0, h: Number(box.h) || 12 });
    }
  }
  return lines;
}

export async function detectFields(bytes: Uint8Array): Promise<DetectedPdf> {
  const mupdf = (await import("mupdf")) as unknown as { Document: { openDocument(data: Uint8Array, magic: string): { countPages(): number; loadPage(index: number): PdfPage } } };
  const doc = mupdf.Document.openDocument(bytes, "application/pdf");
  const pageCount = Math.min(doc.countPages(), 30);
  const pages: SignPage[] = [];
  const fields: SignField[] = [];
  for (let index = 0; index < pageCount; index += 1) {
    const page = doc.loadPage(index);
    const bounds = page.getBounds();
    const size = { width: Math.max(1, bounds[2] - bounds[0]), height: Math.max(1, bounds[3] - bounds[1]) };
    pages.push(size);
    for (const widget of page.getWidgets()) {
      const rect = widget.getRect();
      const x = rect[0] ?? 0;
      const y = rect[1] ?? 0;
      const w = Math.max(8, (rect[2] ?? x) - x);
      const h = Math.max(8, (rect[3] ?? y) - y);
      const named = fromName(widget.getLabel() || widget.getFieldType());
      const kind: SignKind = widget.isCheckbox() || widget.isRadioButton() ? "checkbox" : named.kind;
      const next: SignField = {
        id: fieldId(),
        kind,
        label: named.label,
        page: index,
        x,
        y,
        w,
        h,
        required: kind === "signature" || kind === "name",
        map: kind === "checkbox" ? "" : named.map,
      };
      if (!fields.some((field) => field.page === index && overlaps(field, next))) fields.push(next);
    }
    for (const line of linesFrom(page.toStructuredText("preserve-whitespace").asJSON())) {
      const box = /^\s*(?:\[[\s_xX]*\]|\([\s_xX]*\)|[☐□◼◻])\s*/.exec(line.text);
      if (box) {
        const next: SignField = {
          id: fieldId(),
          kind: "checkbox",
          label: line.text.replace(box[0], "").trim().slice(0, 80) || "Checkbox",
          page: index,
          x: line.x,
          y: line.y,
          w: Math.min(16, Math.max(12, line.h)),
          h: Math.min(16, Math.max(12, line.h)),
          required: false,
          map: "",
        };
        if (!fields.some((field) => field.page === index && overlaps(field, next))) fields.push(next);
        continue;
      }
      const rule = RULES.find((item) => item.test.test(line.text));
      if (!rule || line.text.length > 80) continue;
      const spot = placeBeside(line, size, rule.kind);
      const next: SignField = {
        id: fieldId(),
        kind: rule.kind,
        label: rule.label,
        page: index,
        ...spot,
        required: rule.kind === "signature" || rule.kind === "name",
        map: rule.map,
      };
      if (next.x + next.w > size.width - 8 || next.y + next.h > size.height - 8) continue;
      if (!fields.some((field) => field.page === index && overlaps(field, next))) fields.push(next);
    }
  }
  return { pageCount, pages, fields: fields.slice(0, 80) };
}
