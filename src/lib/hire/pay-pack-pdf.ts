import 'server-only';

import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { PaySignRecord } from './pay-pack';

export type PayParticulars = Pick<PaySignRecord, 'title' | 'candidateName' | 'candidateEmail' | 'companyName' | 'companyAbn' | 'role' | 'site' | 'startDate' | 'rate' | 'roster'> & {
  award?: string;
  classification?: string;
  mobile?: string;
  firstName?: string;
  lastName?: string;
};

function wrap(value: string, width: number) {
  const words = value.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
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
  return lines.length ? lines : [''];
}

async function docxText(bytes: Buffer) {
  const zip = await JSZip.loadAsync(bytes);
  const xml = await zip.file('word/document.xml')?.async('string');
  return (xml ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function fillKnownFields(pdf: PDFDocument, particulars: PayParticulars) {
  try {
    const form = pdf.getForm();
    const values: [RegExp, string][] = [
      [/full.?name|employee.?name|candidate|worker/i, particulars.candidateName],
      [/email/i, particulars.candidateEmail],
      [/company|client|employer/i, particulars.companyName],
      [/abn/i, particulars.companyAbn],
      [/role|position|job/i, particulars.role],
      [/site|location/i, particulars.site],
      [/start/i, particulars.startDate],
      [/rate|pay|wage/i, particulars.rate],
      [/roster|shift/i, particulars.roster],
    ];
    for (const field of form.getFields()) {
      const name = field.getName();
      const match = values.find(([test]) => test.test(name));
      if (!match) continue;
      const text = form.getTextField(name);
      text.setText(match[1].slice(0, 120));
    }
  } catch {
    // Masters without fillable fields still get the particulars page.
  }
}

async function appendParticulars(pdf: PDFDocument, particulars: PayParticulars, signed?: { name: string; at: string; png?: string | null }) {
  const page = pdf.insertPage(0, [595.28, 841.89]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const script = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const ink = rgb(0.08, 0.08, 0.1);
  let y = 790;
  page.drawText('COBBA BOT · Cobba Pay', { x: 48, y, size: 11, font, color: rgb(0.35, 0.35, 0.38) });
  y -= 28;
  page.drawText(particulars.title, { x: 48, y, size: 20, font: bold, color: ink });
  y -= 28;
  const rows = [
    ['Candidate', particulars.candidateName],
    ['First name', particulars.firstName || ''],
    ['Last name', particulars.lastName || ''],
    ['Candidate email', particulars.candidateEmail],
    ['Mobile', particulars.mobile || ''],
    ['Client / company', particulars.companyName],
    ['ABN', particulars.companyAbn || 'Not recorded'],
    ['Role', particulars.role],
    ['Site', particulars.site],
    ['Start date', particulars.startDate],
    ['Modern Award', particulars.award || ''],
    ['Classification', particulars.classification || ''],
    ['Pay rate', particulars.rate || 'As quoted'],
    ['Roster', particulars.roster || 'As quoted'],
  ].filter((row) => row[1]);
  for (const [label, value] of rows) {
    page.drawText(label, { x: 48, y, size: 10, font, color: rgb(0.35, 0.35, 0.38) });
    y -= 16;
    for (const line of wrap(value, 78)) {
      page.drawText(line, { x: 48, y, size: 12, font: bold, color: ink });
      y -= 16;
    }
    y -= 8;
  }
  y -= 8;
  page.drawText('These particulars were filled from the approved Cobba Pay quote.', { x: 48, y, size: 10, font, color: rgb(0.3, 0.3, 0.32) });
  y -= 36;
  page.drawText('Candidate signature', { x: 48, y, size: 10, font, color: rgb(0.35, 0.35, 0.38) });
  y -= 28;
  if (signed?.png) {
    try {
      const image = await pdf.embedPng(Buffer.from(signed.png.replace(/^data:image\/png;base64,/, ''), 'base64'));
      page.drawImage(image, { x: 48, y: y - 36, width: 220, height: 56 });
      y -= 52;
    } catch {
      page.drawText(signed.name, { x: 48, y, size: 18, font: script, color: ink });
      y -= 24;
    }
  } else if (signed) {
    page.drawText(signed.name, { x: 48, y, size: 18, font: script, color: ink });
    y -= 24;
  } else {
    page.drawLine({ start: { x: 48, y }, end: { x: 280, y }, thickness: 1, color: rgb(0.6, 0.6, 0.62) });
    y -= 24;
  }
  if (signed) page.drawText(`Signed ${signed.at} AWST`, { x: 48, y, size: 10, font, color: ink });
}

export async function buildPayPackPdf(master: Buffer, contentType: string, particulars: PayParticulars) {
  const pdf = master.subarray(0, 4).toString() === '%PDF' || contentType.includes('pdf')
    ? await PDFDocument.load(master)
    : await PDFDocument.create();
  if (pdf.getPageCount() === 0) {
    const text = contentType.includes('word') || master.subarray(0, 2).toString() === 'PK' ? await docxText(master) : '';
    const page = pdf.addPage([595.28, 841.89]);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    page.drawText(particulars.title, { x: 48, y: 790, size: 18, font });
    let y = 760;
    for (const line of wrap(text || 'Master template attached for electronic signing.', 86).slice(0, 36)) {
      page.drawText(line, { x: 48, y, size: 11, font });
      y -= 16;
    }
  } else {
    fillKnownFields(pdf, particulars);
  }
  await appendParticulars(pdf, particulars);
  return Buffer.from(await pdf.save());
}

export async function stampPayPackPdf(original: Buffer, particulars: PayParticulars, signed: { name: string; at: string; png?: string | null }) {
  const pdf = await PDFDocument.load(original);
  await appendParticulars(pdf, particulars, signed);
  return Buffer.from(await pdf.save());
}
