import 'server-only';

import JSZip from 'jszip';
import { gatewayToken } from '@/lib/engine/gateway-auth';

export type ParsedCv = {
  firstName: string;
  lastName: string;
  mobile: string;
  email: string;
};

const EMPTY: ParsedCv = { firstName: '', lastName: '', mobile: '', email: '' };

function clean(value: string) {
  return value.replace(/\s+/g, ' ').trim();
}

function titleCase(value: string) {
  return clean(value)
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function splitName(full: string): Pick<ParsedCv, 'firstName' | 'lastName'> {
  const parts = clean(full).replace(/[^A-Za-z' -]/g, ' ').split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '' };
  if (parts.length === 1) return { firstName: titleCase(parts[0]), lastName: '' };
  return { firstName: titleCase(parts[0]), lastName: titleCase(parts.slice(1).join(' ')) };
}

function formatMobile(raw: string) {
  const digits = raw.replace(/\D/g, '');
  const local = digits.startsWith('61') && digits.length === 11 ? `0${digits.slice(2)}` : digits;
  if (!/^04\d{8}$/.test(local)) return '';
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}

function oleText(bytes: Buffer) {
  const latin = bytes.toString('latin1');
  const utf16: string[] = [];
  for (let index = 0; index < bytes.length - 1; index += 2) {
    const code = bytes[index] | (bytes[index + 1] << 8);
    if (code >= 32 && code < 127) utf16.push(String.fromCharCode(code));
    else if (utf16.length && utf16[utf16.length - 1] !== ' ') utf16.push(' ');
  }
  const printable = latin.replace(/[^\x20-\x7E\n\r\t]+/g, ' ');
  return `${printable}\n${utf16.join('')}`;
}

export async function extractCvText(fileName: string, bytes: Buffer) {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.docx') || bytes.subarray(0, 2).toString() === 'PK') {
    const zip = await JSZip.loadAsync(bytes);
    const xml = await zip.file('word/document.xml')?.async('string');
    return (xml ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  if (lower.endsWith('.doc') || bytes.subarray(0, 8).toString('hex') === 'd0cf11e0a1b11ae1') {
    return oleText(bytes).replace(/\s+/g, ' ').trim();
  }
  let text = bytes.toString('latin1');
  if (bytes.subarray(0, 4).toString() === '%PDF' || lower.endsWith('.pdf')) {
    try {
      const mupdf = (await import('mupdf')) as unknown as {
        Document: { openDocument(data: Uint8Array, magic: string): { countPages(): number; loadPage(index: number): { toStructuredText(mode?: string): { asJSON(): string } } } };
      };
      const doc = mupdf.Document.openDocument(new Uint8Array(bytes), 'application/pdf');
      const chunks: string[] = [];
      for (let index = 0; index < Math.min(doc.countPages(), 8); index += 1) {
        const parsed = JSON.parse(doc.loadPage(index).toStructuredText('preserve-whitespace').asJSON()) as { blocks?: { lines?: { text?: string }[] }[] };
        for (const block of parsed.blocks ?? []) {
          for (const line of block.lines ?? []) if (line.text) chunks.push(line.text);
        }
      }
      if (chunks.length) text = chunks.join('\n');
    } catch {
      // Byte scan still finds emails and mobiles stored in the PDF.
    }
  }
  return text;
}

export function parseCvFields(text: string): ParsedCv {
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]?.toLowerCase() ?? '';
  const mobileMatch = text.match(/(?:\+?61|0)[\s.-]*4(?:[\s.-]*\d){8}/);
  const mobile = mobileMatch ? formatMobile(mobileMatch[0]) : '';
  const labelled = text.match(/(?:^|\n)\s*(?:name|full name|candidate)\s*[:\-]\s*([A-Za-z][A-Za-z' -]{1,60})/i);
  let name = labelled?.[1] ? splitName(labelled[1]) : { firstName: '', lastName: '' };
  if (!name.firstName) {
    const lines = text.split(/\n+/).map((line) => clean(line)).filter(Boolean).slice(0, 12);
    const guess = lines.find((line) => /^[A-Za-z][A-Za-z' -]{2,40}$/.test(line) && line.split(' ').length >= 2 && line.split(' ').length <= 4 && !/resume|curriculum|vitae|profile|contact/i.test(line));
    if (guess) name = splitName(guess);
  }
  return { firstName: name.firstName, lastName: name.lastName, mobile, email };
}

function missing(fields: ParsedCv) {
  return !fields.firstName || !fields.lastName || !fields.mobile || !fields.email;
}

async function fillFromModel(text: string, current: ParsedCv): Promise<ParsedCv> {
  if (!missing(current) || text.trim().length < 20) return current;
  const direct = process.env.COBBA_XAI_API_KEY?.trim() || process.env.XAI_API_KEY?.trim();
  const gateway = direct ? "" : await gatewayToken();
  const key = direct || gateway;
  if (!key) return current;
  const gatewayModel = process.env.AI_GATEWAY_MODEL?.trim();
  try {
    const response = await fetch(direct ? "https://api.x.ai/v1/chat/completions" : "https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: direct
          ? process.env.XAI_MODEL?.trim() || "grok-4.7"
          : gatewayModel?.includes("/")
            ? gatewayModel
            : `spacexai/${process.env.XAI_MODEL?.trim() || "grok-4.7"}`,
        temperature: 0,
        messages: [
          {
            role: "system",
            content: "Extract the candidate first name, last name, Australian mobile, and email from a CV. Return JSON only with keys firstName, lastName, mobile, email. Use an empty string when a field is not on the CV.",
          },
          { role: "user", content: text.slice(0, 6000) },
        ],
      }),
    });
    if (!response.ok) return current;
    const payload = await response.json() as { choices?: { message?: { content?: string } }[] };
    const raw = payload.choices?.[0]?.message?.content ?? "";
    const json = raw.match(/\{[\s\S]*\}/)?.[0];
    if (!json) return current;
    const parsed = JSON.parse(json) as Partial<ParsedCv>;
    return {
      firstName: current.firstName || clean(String(parsed.firstName ?? "")).slice(0, 80),
      lastName: current.lastName || clean(String(parsed.lastName ?? "")).slice(0, 80),
      mobile: current.mobile || formatMobile(String(parsed.mobile ?? "")),
      email: current.email || clean(String(parsed.email ?? "")).toLowerCase().slice(0, 200),
    };
  } catch {
    return current;
  }
}

export async function parseCvFile(fileName: string, bytes: Buffer): Promise<ParsedCv> {
  try {
    const text = await extractCvText(fileName, bytes);
    const parsed = parseCvFields(text);
    return fillFromModel(text, parsed);
  } catch {
    return { ...EMPTY };
  }
}
