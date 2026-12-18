import { createHash } from "node:crypto";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { SignField, SignPage } from "./types";

function wrapLine(value: string, width: number) {
  const words = value.split(" ").filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > width && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [value];
}

export function sha256(bytes: Uint8Array) {
  return createHash("sha256").update(bytes).digest("hex");
}

function pngBytes(value: string) {
  const trimmed = value.trim();
  const data = trimmed.startsWith("data:") ? trimmed.slice(trimmed.indexOf(",") + 1) : trimmed;
  if (!data) return null;
  return Buffer.from(data, "base64");
}

export async function stampSignedPdf(input: {
  original: Uint8Array;
  pages: SignPage[];
  fields: SignField[];
  values: Record<string, string>;
  signaturePng: string;
  initialsPng: string;
  signatureText: string;
  initialsText: string;
  certificate: string[];
  brand?: string;
}) {
  const pdf = await PDFDocument.load(input.original);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const script = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const ink = rgb(0.07, 0.07, 0.08);
  for (const field of input.fields) {
    const page = pdf.getPage(field.page);
    if (!page) continue;
    const height = input.pages[field.page]?.height || page.getHeight();
    const y = height - field.y - field.h;
    if (field.kind === "checkbox") {
      if (input.values[field.id] !== "Yes") continue;
      page.drawLine({ start: { x: field.x + 2, y: y + 3 }, end: { x: field.x + field.w * 0.4, y: y + field.h * 0.45 }, thickness: 1.6, color: ink });
      page.drawLine({ start: { x: field.x + field.w * 0.4, y: y + field.h * 0.45 }, end: { x: field.x + field.w - 2, y: y + field.h - 2 }, thickness: 1.6, color: ink });
      continue;
    }
    const png = field.kind === "signature" ? pngBytes(input.signaturePng) : field.kind === "initials" ? pngBytes(input.initialsPng) : null;
    if (png && png.byteLength > 32) {
      const image = await pdf.embedPng(png);
      page.drawImage(image, { x: field.x, y, width: field.w, height: field.h });
      continue;
    }
    const typed = field.kind === "signature" ? input.signatureText : field.kind === "initials" ? input.initialsText : input.values[field.id] ?? "";
    const text = typed.replace(/\s+/g, " ").trim().slice(0, 180);
    if (!text) continue;
    const size = Math.max(8, Math.min(field.kind === "signature" || field.kind === "initials" ? 16 : 11, field.h - 4));
    page.drawText(text, {
      x: field.x + 2,
      y: y + Math.max(2, (field.h - size) / 2),
      size,
      font: field.kind === "signature" || field.kind === "initials" ? script : font,
      color: ink,
      maxWidth: Math.max(8, field.w - 4),
    });
  }

  const sheet = pdf.addPage([612, 792]);
  sheet.drawRectangle({ x: 0, y: 742, width: 612, height: 50, color: rgb(0.95, 0.42, 0.11) });
  sheet.drawText((input.brand || "Signed document").slice(0, 42), { x: 48, y: 762, size: 18, font, color: rgb(0.02, 0.02, 0.02) });
  sheet.drawText("Electronic Signature Audit Certificate", { x: 48, y: 700, size: 16, font, color: ink });
  let cursor = 668;
  for (const line of input.certificate) {
    const clean = [...line].filter((char) => char >= " " && char <= "~").join("").trim();
    if (!clean) {
      cursor -= 10;
      continue;
    }
    const chunks = wrapLine(clean, 88);
    for (const chunk of chunks) {
      if (cursor < 48) break;
      sheet.drawText(chunk, { x: 48, y: cursor, size: 10, font, color: ink });
      cursor -= 16;
    }
  }
  const bytes = await pdf.save();
  return new Uint8Array(bytes);
}
