import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { AnswerLine } from "./compose";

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
  return lines.length > 0 ? lines : [""];
}

export async function answersPdf(title: string, rows: AnswerLine[], brand = "Onboarding") {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  let page = doc.addPage([595.28, 841.89]);
  let y = 800;
  const draw = (text: string, size: number) => {
    if (y < 48) {
      page = doc.addPage([595.28, 841.89]);
      y = 800;
    }
    page.drawText(text, { x: 48, y, size, font, color: rgb(0.1, 0.1, 0.1) });
    y -= size + 6;
  };
  draw((brand || "Onboarding").slice(0, 80), 11);
  draw(title.slice(0, 80), 16);
  y -= 6;
  for (const row of rows) {
    for (const line of wrap(`${row.label}: ${row.value || "—"}`, 90)) draw(line, 11);
  }
  return Buffer.from(await doc.save());
}

export async function prependAnswers(answers: Buffer, imagePdf: Buffer) {
  const doc = await PDFDocument.create();
  const first = await PDFDocument.load(answers);
  const second = await PDFDocument.load(imagePdf);
  const copied = [...(await doc.copyPages(first, first.getPageIndices())), ...(await doc.copyPages(second, second.getPageIndices()))];
  for (const page of copied) doc.addPage(page);
  return Buffer.from(await doc.save());
}
