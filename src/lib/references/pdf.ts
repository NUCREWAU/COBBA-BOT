import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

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
  return lines;
}

export async function referencePdf(input: {
  candidate: string;
  referee: string;
  company: string;
  position: string;
  relationship: string;
  started: string;
  ended: string;
  duties: string;
  performance: string;
  safety: string;
  reliability: string;
  reemploy: string;
  comments: string;
  signature: string;
  signedOn: string;
  brand?: string;
}) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595.28, 841.89]);
  const brand = (input.brand || "Reference").slice(0, 80);
  page.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: rgb(1, 1, 1) });
  page.drawRectangle({ x: 0, y: 792, width: 595.28, height: 50, color: rgb(0.05, 0.05, 0.05) });
  page.drawText(brand, { x: 48, y: 812, size: 16, font, color: rgb(1, 1, 1) });
  page.drawText("Reference", { x: 48, y: 798, size: 10, font, color: rgb(0.95, 0.55, 0.25) });
  const rows = [
    `${brand} reference`,
    "",
    `Candidate: ${input.candidate}`,
    `Referee: ${input.referee}`,
    `Company: ${input.company}`,
    `Position: ${input.position}`,
    `Relationship: ${input.relationship}`,
    `Worked together: ${input.started || "—"} to ${input.ended || "—"}`,
    `Role and duties: ${input.duties || "—"}`,
    `Performance: ${input.performance || "—"}`,
    `Safety: ${input.safety || "—"}`,
    `Reliability: ${input.reliability || "—"}`,
    `Would re-employ: ${input.reemploy}`,
    `Comments: ${input.comments || "—"}`,
    `Signed: ${input.signature}`,
    `Date: ${input.signedOn}`,
  ];
  let y = 760;
  for (const row of rows) {
    for (const line of wrap(row, 90)) {
      if (y < 48) break;
      page.drawText(line, { x: 48, y, size: 11, font, color: rgb(0.1, 0.1, 0.1) });
      y -= 16;
    }
  }
  return Buffer.from(await doc.save());
}
