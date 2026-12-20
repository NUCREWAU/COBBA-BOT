import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { REFERENCE_SECTIONS, normaliseReferenceAnswers } from "./questions";

function wrap(text: string, width: number) {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > width) {
      if (line) lines.push(line);
      line = word.slice(0, width);
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : ["—"];
}

export async function referencePdf(input: {
  candidate: string;
  role?: string;
  referee: string;
  brand?: string;
  answers: Record<string, unknown>;
}) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const brand = (input.brand || "Reference").slice(0, 80);
  const answers = normaliseReferenceAnswers(input.answers);
  let page = doc.addPage([595.28, 841.89]);
  let y = 0;
  let started = false;

  const startPage = () => {
    if (started) page = doc.addPage([595.28, 841.89]);
    started = true;
    page.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: rgb(1, 1, 1) });
    page.drawRectangle({ x: 0, y: 792, width: 595.28, height: 50, color: rgb(0.06, 0.07, 0.08) });
    page.drawText(brand, { x: 48, y: 812, size: 16, font: bold, color: rgb(1, 1, 1) });
    page.drawText("Reference check", { x: 48, y: 798, size: 10, font, color: rgb(0.95, 0.42, 0.11) });
    y = 760;
  };

  const ensure = (needed: number) => {
    if (y - needed < 48) startPage();
  };

  const write = (text: string, size: number, color = rgb(0.1, 0.1, 0.1), face = font) => {
    for (const line of wrap(text, size > 12 ? 78 : 92)) {
      ensure(16);
      page.drawText(line, { x: 48, y, size, font: face, color });
      y -= size + 5;
    }
  };

  startPage();
  write(`${brand} reference check`, 14, rgb(0.1, 0.1, 0.1), bold);
  write(`Candidate: ${input.candidate}${input.role ? ` · ${input.role}` : ""}`, 11);
  write(`Referee: ${input.referee}`, 11);
  y -= 8;

  for (const section of REFERENCE_SECTIONS) {
    ensure(28);
    write(section.title, 12, rgb(0.95, 0.42, 0.11), bold);
    for (const row of section.rows) {
      const value = answers[row.key] || "—";
      write(row.label, 10, rgb(0.25, 0.25, 0.25), bold);
      write(value, 11);
      y -= 4;
    }
    y -= 6;
  }

  return Buffer.from(await doc.save());
}
