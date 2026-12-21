import 'server-only';

import JSZip from 'jszip';
import { detectFields } from '@/lib/signing/detect';
import type { TemplateFormField } from './onboard-catalog';

const FALLBACK_FIELDS: { label: string; kind: string }[] = [
  { label: 'Full Name', kind: 'name' },
  { label: 'DOB', kind: 'date' },
  { label: 'Mobile', kind: 'text' },
  { label: 'Licence Number', kind: 'text' },
  { label: 'Emergency Contact', kind: 'text' },
  { label: 'Digital Signature', kind: 'signature' },
  { label: 'Date DD/MM/YYYY', kind: 'date' },
];

function fieldId(label: string, index: number) {
  return `fld-${index}-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`;
}

function wetInk(text: string, fileName: string) {
  return /wet[\s-]?ink|print(?:\s+and)?\s+sign|original signature|wet signature|sign in ink/i.test(`${fileName} ${text}`);
}

async function docxText(bytes: Buffer) {
  const zip = await JSZip.loadAsync(bytes);
  const xml = await zip.file('word/document.xml')?.async('string');
  return (xml ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

async function pdfText(bytes: Uint8Array) {
  const mupdf = (await import('mupdf')) as unknown as {
    Document: { openDocument(data: Uint8Array, magic: string): { countPages(): number; loadPage(index: number): { toStructuredText(mode?: string): { asJSON(): string } } } };
  };
  const doc = mupdf.Document.openDocument(bytes, 'application/pdf');
  const chunks: string[] = [];
  for (let index = 0; index < Math.min(doc.countPages(), 20); index += 1) {
    try {
      const parsed = JSON.parse(doc.loadPage(index).toStructuredText('preserve-whitespace').asJSON()) as { blocks?: { lines?: { text?: string }[] }[] };
      for (const block of parsed.blocks ?? []) {
        for (const line of block.lines ?? []) if (line.text) chunks.push(line.text);
      }
    } catch {
      // Keep scanning the remaining pages.
    }
  }
  return chunks.join(' ');
}

function mergeFields(detected: TemplateFormField[]) {
  const fields = [...detected];
  for (const fallback of FALLBACK_FIELDS) {
    if (!fields.some((field) => field.label.toLowerCase() === fallback.label.toLowerCase())) {
      fields.push({ id: fieldId(fallback.label, fields.length), label: fallback.label, kind: fallback.kind, enabled: true });
    }
  }
  return fields.slice(0, 24);
}

export async function scanTemplateForm(fileName: string, bytes: Buffer) {
  const lower = fileName.toLowerCase();
  const pdf = lower.endsWith('.pdf') || bytes.subarray(0, 4).toString() === '%PDF';
  const docx = lower.endsWith('.docx');
  if (!pdf && !docx) throw new Error('Upload a PDF or DOCX client site form.');
  let text = '';
  let detected: TemplateFormField[] = [];
  if (pdf) {
    const view = new Uint8Array(bytes);
    text = await pdfText(view);
    const found = await detectFields(view);
    detected = found.fields.map((field, index) => ({
      id: field.id || fieldId(field.label, index),
      label: field.label,
      kind: field.kind,
      enabled: true,
    }));
  } else {
    text = await docxText(bytes);
    detected = FALLBACK_FIELDS.filter((field) => text.toLowerCase().includes(field.label.toLowerCase().split(' ')[0])).map((field, index) => ({
      id: fieldId(field.label, index),
      label: field.label,
      kind: field.kind,
      enabled: true,
    }));
  }
  const mode = wetInk(text, fileName) ? 'wet-ink' as const : 'esign' as const;
  return {
    fileName,
    mode,
    fields: mergeFields(detected),
    textPreview: text.slice(0, 280),
  };
}
