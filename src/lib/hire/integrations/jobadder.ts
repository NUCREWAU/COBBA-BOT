import 'server-only';

import {
  JOBADDER_DEFAULT_LOCATION_ID,
  JOBADDER_IDS,
  JOBADDER_OPEN_STATUS_ID,
  defaultRecruiterId,
  findCategory,
  findSubCategory,
  isLocationId,
  jobAdderSource,
  type JobAdderSalaryType,
  type JobAdderWorkTypeKey,
} from '../jobadder-fields';

export { JOBADDER_IDS };

/**
 * NUCREW recruitment account. Cobba creates the job when the client lodges, and keeps the job ID for every later step.
 * Field IDs come from src/lib/hire/jobadder-fields.ts.
 */
let cached: { token: string; exp: number } | null = null;

async function token() {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const res = await fetch('https://id.jobadder.com/connect/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: process.env.JOBADDER_REFRESH_TOKEN!,
      client_id: process.env.JOBADDER_CLIENT_ID!,
      client_secret: process.env.JOBADDER_CLIENT_SECRET!,
    }),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Job sign-in failed: ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}

export type LodgedVacancy = {
  title: string;
  positions: number;
  workType: JobAdderWorkTypeKey;
  industry: string;
  specialty?: string | null;
  workplace: string;
  locationId?: number | null;
  salaryType: JobAdderSalaryType;
  startDate?: string | null;
  duration?: string | null;
  payText: string;
  hoursText?: string | null;
  roster?: string | null;
  remote?: Record<string, string> | null;
  duties?: string | null;
  mustHaves: string[];
  adOption: 'brand' | 'behalf' | 'none';
  companyId?: number | null;                       // the client's company on the recruitment account
  contactId?: number | null;
};

function description(v: LodgedVacancy) {
  const lines = [
    v.duties ? `DUTIES\n${v.duties}` : '',
    v.mustHaves.length ? `MUST-HAVES\n- ${v.mustHaves.join('\n- ')}` : '',
    `PAY AND HOURS\n${v.payText}${v.hoursText ? `, ${v.hoursText}` : ''}${v.roster ? `, roster ${v.roster}` : ''}`,
    v.workplace ? `WORKPLACE\n${v.workplace}` : '',
    v.remote ? `REMOTE WORK\n${Object.entries(v.remote).map(([k, x]) => `${k}: ${x}`).join('\n')}` : '',
    `ADVERTISING\n${{ brand: 'SEEK ad, client brand', behalf: 'SEEK ad, on behalf', none: "Talent Search · Skip online advertising and go straight into COBBA's talent network and ATS." }[v.adOption]}`,
  ];
  return lines.filter(Boolean).join('\n\n');
}

/** Pull the first one or two money amounts out of the free-text pay field. */
function salaryFromPay(payText: string, ratePer: JobAdderSalaryType) {
  const amounts = [...payText.matchAll(/\$?\s*(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)/g)]
    .map((m) => Number(m[1].replace(/,/g, '')))
    .filter((n) => Number.isFinite(n) && n > 0)
    .slice(0, 2);
  const salary: { ratePer: JobAdderSalaryType; rateLow?: number; rateHigh?: number; currency: 'AUD' } = { ratePer, currency: 'AUD' };
  if (amounts.length === 1) {
    salary.rateLow = amounts[0];
    salary.rateHigh = amounts[0];
  } else if (amounts.length === 2) {
    salary.rateLow = Math.min(amounts[0], amounts[1]);
    salary.rateHigh = Math.max(amounts[0], amounts[1]);
  }
  return salary;
}

export async function createJob(v: LodgedVacancy): Promise<string> {
  const base = process.env.JOBADDER_API_BASE!;
  const category = findCategory(v.industry);
  const subCategory = findSubCategory(v.industry, v.specialty);
  const locationId = v.locationId && isLocationId(v.locationId) ? v.locationId : JOBADDER_DEFAULT_LOCATION_ID;
  const recruiterId = defaultRecruiterId();
  const res = await fetch(`${base}/jobs`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jobTitle: v.title.trim().slice(0, 100),
      companyId: v.companyId ?? undefined,
      contactId: v.contactId ?? undefined,
      jobDescription: description(v),
      numberOfJobs: Math.min(200, Math.max(1, v.positions)),
      workTypeId: JOBADDER_IDS.workType[v.workType],
      category: category
        ? { categoryId: category.id, subCategoryId: subCategory?.id }
        : undefined,
      location: { locationId },
      salary: salaryFromPay(v.payText, v.salaryType),
      statusId: JOBADDER_OPEN_STATUS_ID,
      startDate: v.startDate ?? undefined,
      duration: v.duration ?? undefined,
      source: jobAdderSource(),
      skillTags: v.mustHaves.slice(0, 10),
      ownerUserId: recruiterId,
      recruiterUserIds: [recruiterId],
    }),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Job create failed: ${res.status} ${await res.text()}`);
  const j = (await res.json()) as { jobId: number };
  return String(j.jobId);
}
