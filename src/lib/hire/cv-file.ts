import 'server-only';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { hireDemoEnabled } from './demo-flag';
import { DEMO_SHORTLIST, DEMO_STAGE_CANDIDATES } from './demo';
import { candidateName } from './format';
import { cvFileName, type CandidateCv } from './cv';

const ALLOWED_STAGES = ['contacted', 'interested', 'shortlisted', 'interview', 'hired'];
const MAX_BYTES = 12 * 1024 * 1024;
const CANDIDATE_COLUMNS = 'id, first_name, last_initial, location, cv_url, resume_url, cv_path';
const CANDIDATE_COLUMNS_FALLBACK = 'id, first_name, last_initial, location';

type CvRecord = CandidateCv & {
  cv_url?: string | null;
  resume_url?: string | null;
  cv_path?: string | null;
};

function one<T>(value: T | T[] | null | undefined): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}

function httpsUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase();
    if (host === 'localhost' || host.endsWith('.local') || host === '127.0.0.1' || host === '::1') return null;
    return url.toString();
  } catch {
    return null;
  }
}

async function demoRecord(candidateId: string): Promise<CvRecord | null> {
  const short = DEMO_SHORTLIST.find((row) => row.candidate.id === candidateId);
  if (short) {
    return {
      id: short.candidate.id,
      first_name: short.candidate.first_name,
      last_initial: short.candidate.last_initial,
      headline: short.headline,
      role: short.vacancy.title,
      location: short.headline?.split('·').at(-1)?.trim() ?? null,
      form: short.form,
    };
  }
  const stage = DEMO_STAGE_CANDIDATES.find((row) => row.candidate.id === candidateId);
  return stage?.candidate ?? null;
}

async function liveRecord(customerId: string, candidateId: string): Promise<CvRecord | null> {
  const admin = createAdminClient();
  const sb = admin ?? await createClient();
  const run = (columns: string) => sb.from('vacancy_candidates')
    .select(`id, stage, headline, hire_candidates(${columns}), vacancies!inner(id, title, customer_id), form_answers(answers)`)
    .eq('candidate_id', candidateId)
    .eq('vacancies.customer_id', customerId)
    .in('stage', ALLOWED_STAGES)
    .limit(1);
  let { data, error } = await run(CANDIDATE_COLUMNS);
  if (error && /cv_url|resume_url|cv_path/i.test(error.message)) ({ data, error } = await run(CANDIDATE_COLUMNS_FALLBACK));
  if (error || !data?.[0]) return null;
  const row = data[0] as unknown as {
    headline: string | null;
    hire_candidates: unknown;
    vacancies: unknown;
    form_answers: unknown;
  };
  const candidate = one(row.hire_candidates as {
    id: string; first_name: string; last_initial: string; location?: string | null;
    cv_url?: string | null; resume_url?: string | null; cv_path?: string | null;
  } | null);
  const vacancy = one(row.vacancies as { title: string } | null);
  if (!candidate) return null;
  const form = ((one(row.form_answers) as { answers?: { label: string; value: string }[] } | null)?.answers) ?? [];
  return {
    id: candidate.id,
    first_name: candidate.first_name,
    last_initial: candidate.last_initial,
    headline: row.headline,
    role: vacancy?.title ?? null,
    location: candidate.location ?? null,
    form,
    cv_url: candidate.cv_url ?? null,
    resume_url: candidate.resume_url ?? null,
    cv_path: candidate.cv_path ?? null,
    hasFile: Boolean(candidate.cv_url || candidate.resume_url || candidate.cv_path),
  };
}

async function downloadPath(path: string) {
  const admin = createAdminClient();
  if (!admin) return null;
  for (const bucket of ['documents', 'vacancy-docs']) {
    const stored = await admin.storage.from(bucket).download(path);
    if (stored.error || !stored.data) continue;
    const bytes = new Uint8Array(await stored.data.arrayBuffer());
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) continue;
    return { bytes, contentType: stored.data.type || 'application/pdf' };
  }
  return null;
}

async function downloadUrl(url: string) {
  const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(12000) });
  if (!response.ok) return null;
  const type = response.headers.get('content-type') || 'application/pdf';
  if (!/pdf|octet-stream|msword|officedocument/i.test(type) && !url.toLowerCase().includes('.pdf')) return null;
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) return null;
  return { bytes, contentType: type.includes('pdf') ? 'application/pdf' : type };
}

function wrap(text: string, width: number) {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > width) {
      if (line) lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

async function summaryPdf(record: CvRecord) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.08, 0.09, 0.1);
  const muted = rgb(0.35, 0.37, 0.4);
  let y = 790;
  const write = (text: string, size: number, face = font, colour = ink, width = 78) => {
    for (const line of wrap(text, width)) {
      page.drawText(line, { x: 48, y, size, font: face, color: colour });
      y -= size + 8;
    }
  };
  write('CV / Resume', 11, bold, muted);
  write(candidateName(record), 22, bold, ink, 36);
  if (record.role) write(record.role, 12, font, muted);
  if (record.headline) write(record.headline, 12);
  if (record.location) write(`Location: ${record.location}`, 12);
  y -= 8;
  for (const row of record.form ?? []) {
    if (y < 96) break;
    write(`${row.label}: ${row.value}`, 11);
  }
  y = Math.max(56, Math.min(y - 16, 96));
  write('Original CV file is not on file yet. This summary is shown so you can still review the candidate.', 10, font, muted, 86);
  return pdf.save();
}

export async function readCandidateCvFile(customerId: string, candidateId: string) {
  const record = hireDemoEnabled() ? await demoRecord(candidateId) : await liveRecord(customerId, candidateId);
  if (!record) return null;
  const fileName = cvFileName(record);
  if (record.cv_path) {
    const stored = await downloadPath(record.cv_path);
    if (stored) return { ...stored, fileName };
  }
  for (const url of [httpsUrl(record.cv_url), httpsUrl(record.resume_url)]) {
    if (!url) continue;
    try {
      const stored = await downloadUrl(url);
      if (stored) return { ...stored, fileName };
    } catch {
      // Fall through to the in-portal summary so View CV still opens.
    }
  }
  return { bytes: await summaryPdf(record), contentType: 'application/pdf', fileName };
}
