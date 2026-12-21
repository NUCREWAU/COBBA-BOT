import 'server-only';

import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  PAYROLL_DOC_KINDS,
  PAYROLL_DOC_LABELS,
  PAYROLL_PULL_FIELDS,
  type PayrollDocKind,
} from './pay-pack';
import { readPayMasters, writePayMaster } from './pay-pack-store';

const ALIASES: Record<(typeof PAYROLL_PULL_FIELDS)[number]['id'], RegExp> = {
  candidate_name: /candidate[_\s-]?name|employee name|full name|worker name/i,
  role: /\brole\b|job title|position title|classification/i,
  site: /\bsite\b|workplace|work site/i,
  pay_rate: /pay[_\s-]?rate|hourly rate|wage rate/i,
  state: /\bstate\b|australian state/i,
  start_date: /start[_\s-]?date|commencement date/i,
  award: /modern award|\baward\b/i,
  signature: /signature|sign here/i,
  date: /\bdate\b/i,
};

async function documentText(fileName: string, bytes: Buffer) {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.docx') || bytes.subarray(0, 2).toString() === 'PK') {
    const zip = await JSZip.loadAsync(bytes);
    const xml = await zip.file('word/document.xml')?.async('string');
    return (xml ?? '').replace(/<[^>]+>/g, ' ');
  }
  let text = bytes.toString('latin1');
  if (bytes.subarray(0, 4).toString() === '%PDF') {
    try {
      const mupdf = (await import('mupdf')) as unknown as {
        Document: { openDocument(data: Uint8Array, magic: string): { countPages(): number; loadPage(index: number): { toStructuredText(mode?: string): { asJSON(): string } } } };
      };
      const doc = mupdf.Document.openDocument(new Uint8Array(bytes), 'application/pdf');
      const chunks: string[] = [];
      for (let index = 0; index < Math.min(doc.countPages(), 12); index += 1) {
        const parsed = JSON.parse(doc.loadPage(index).toStructuredText('preserve-whitespace').asJSON()) as { blocks?: { lines?: { text?: string }[] }[] };
        for (const block of parsed.blocks ?? []) {
          for (const line of block.lines ?? []) if (line.text) chunks.push(line.text);
        }
      }
      if (chunks.length) text = `${chunks.join(' ')} ${text}`;
    } catch {
      // Byte scan still marks tokens that are stored in the PDF.
    }
  }
  return text;
}

export async function scanPayrollTemplate(fileName: string, bytes: Buffer) {
  const lower = fileName.toLowerCase();
  const pdf = lower.endsWith('.pdf') || bytes.subarray(0, 4).toString() === '%PDF';
  const docx = lower.endsWith('.docx');
  if (!pdf && !docx) throw new Error('Drop a PDF or DOCX document.');
  const text = await documentText(fileName, bytes);
  return PAYROLL_PULL_FIELDS.map((field) => ({
    id: field.id,
    label: field.label,
    kind: field.id === 'signature' ? 'signature' : field.id === 'date' || field.id === 'start_date' ? 'date' : 'text',
    enabled: true,
    detected: ALIASES[field.id].test(text),
  }));
}

async function builtinPdf(title: string) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let y = 780;
  page.drawText(title, { x: 48, y, size: 18, font: bold, color: rgb(0.08, 0.08, 0.1) });
  y -= 36;
  for (const field of PAYROLL_PULL_FIELDS) {
    page.drawText(`${field.label} (${field.id})`, { x: 48, y, size: 12, font, color: rgb(0.15, 0.15, 0.18) });
    y -= 28;
  }
  return Buffer.from(await pdf.save());
}

export async function ensurePayrollTemplates(customerId: string) {
  const masters = await readPayMasters(customerId);
  for (const kind of PAYROLL_DOC_KINDS) {
    if (masters[kind]) continue;
    const title = PAYROLL_DOC_LABELS[kind];
    const bytes = await builtinPdf(title);
    const fields = await scanPayrollTemplate(`${kind}.pdf`, bytes);
    await writePayMaster(customerId, kind, bytes, {
      fileName: `${title}.pdf`,
      mode: 'esign',
      fields,
      savedAt: new Date().toISOString(),
      contentType: 'application/pdf',
      active: true,
    });
    masters[kind] = {
      fileName: `${title}.pdf`,
      mode: 'esign',
      fields,
      savedAt: new Date().toISOString(),
      contentType: 'application/pdf',
      active: true,
    };
  }
  return masters;
}

export function isPayrollDocKind(value: string): value is PayrollDocKind {
  return (PAYROLL_DOC_KINDS as readonly string[]).includes(value);
}
