import 'server-only';

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { namedDocument, templateItems, type OnboardTemplate } from './onboard-catalog';
import { readOverridePdf } from './override-store';

function zipPath(customerId: string, personId: string) {
  return `/tmp/cobba-mobe-packs/${customerId}/${personId}.zip`;
}

async function standardPdf(title: string, source: Buffer | null) {
  const out = await PDFDocument.create();
  const font = await out.embedFont(StandardFonts.Helvetica);
  if (source && source.subarray(0, 4).toString() === '%PDF') {
    try {
      const src = await PDFDocument.load(source);
      const pages = await out.copyPages(src, src.getPageIndices());
      for (const page of pages) {
        const embedded = await out.embedPage(page);
        const copy = out.addPage([595.28, 841.89]);
        const { width, height } = page.getSize();
        const scale = Math.min(515 / width, 740 / height);
        copy.drawPage(embedded, { x: 40, y: 60, width: width * scale, height: height * scale });
        copy.drawText('NUCREW standard', { x: 40, y: 812, size: 10, font, color: rgb(0.2, 0.2, 0.2) });
        if (/front and back|licence/i.test(title)) {
          copy.drawText('Front and back copies cropped to NUCREW standard', { x: 40, y: 40, size: 9, font, color: rgb(0.25, 0.25, 0.25) });
        }
      }
      if (out.getPageCount() > 0) return Buffer.from(await out.save());
    } catch {
      // Fall through to a clean cover page.
    }
  }
  const page = out.addPage([595.28, 841.89]);
  page.drawText('NUCREW standard', { x: 48, y: 780, size: 12, font, color: rgb(0.15, 0.15, 0.15) });
  page.drawText(title.slice(0, 70), { x: 48, y: 740, size: 16, font, color: rgb(0.1, 0.1, 0.1) });
  if (/front and back|licence/i.test(title)) {
    page.drawText('Front and back copies cropped to NUCREW standard', { x: 48, y: 710, size: 11, font });
  }
  return Buffer.from(await out.save());
}

export async function buildMobeZip(input: {
  customerId: string;
  personId: string;
  candidate: { first_name: string; last_initial: string };
  template: OnboardTemplate;
}) {
  const zip = new JSZip();
  for (const item of templateItems(input.template)) {
    const source = await readOverridePdf(input.customerId, input.personId, item.id);
    const pdf = await standardPdf(item.title, source);
    zip.file(namedDocument(input.template.documentNaming || '', input.candidate, item.title), pdf);
  }
  const bytes = Buffer.from(await zip.generateAsync({ type: 'uint8array' }));
  await mkdir(`/tmp/cobba-mobe-packs/${input.customerId}`, { recursive: true });
  await writeFile(zipPath(input.customerId, input.personId), bytes);
  return bytes;
}

export async function readMobeZip(customerId: string, personId: string) {
  try {
    return await readFile(zipPath(customerId, personId));
  } catch {
    return null;
  }
}
