import 'server-only';

/**
 * JobAdder (NUCREW's account). Cobba creates the job when the client lodges, and keeps the job ID for every later step.
 * FIELD IDS: the category, sub-category, work type and custom field IDs below must be filled in from
 * Cobba's export of NUCREW's JobAdder field values. Confirm the request shape against JobAdder's API v2 docs.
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
  if (!res.ok) throw new Error(`JobAdder sign-in failed: ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}

/** Fill from NUCREW's JobAdder field export. */
export const JOBADDER_IDS = {
  workType: { permanent: 0, casual: 0 } as Record<'permanent' | 'casual', number>,
  category: {} as Record<string, number>,          // 'Accounting' -> id
  subCategory: {} as Record<string, number>,       // 'Accounts payable' -> id
  jobSource: 'Cobba Hire',
};

export type LodgedVacancy = {
  title: string;
  positions: number;
  workType: 'permanent' | 'casual';
  industry: string;
  specialty?: string | null;
  workplace: string;
  startDate?: string | null;
  duration?: string | null;
  payText: string;
  hoursText?: string | null;
  roster?: string | null;
  remote?: Record<string, string> | null;
  duties?: string | null;
  mustHaves: string[];
  adOption: 'brand' | 'behalf' | 'none';
  companyId?: number | null;                       // the client's company in JobAdder
  contactId?: number | null;
};

function description(v: LodgedVacancy) {
  const lines = [
    v.duties ? `DUTIES\n${v.duties}` : '',
    v.mustHaves.length ? `MUST-HAVES\n- ${v.mustHaves.join('\n- ')}` : '',
    `PAY AND HOURS\n${v.payText}${v.hoursText ? `, ${v.hoursText}` : ''}${v.roster ? `, roster ${v.roster}` : ''}`,
    v.remote ? `REMOTE WORK\n${Object.entries(v.remote).map(([k, x]) => `${k}: ${x}`).join('\n')}` : '',
    `ADVERTISING\n${{ brand: 'SEEK ad, client brand', behalf: 'SEEK ad, on behalf', none: 'None, talent search only' }[v.adOption]}`,
  ];
  return lines.filter(Boolean).join('\n\n');
}

export async function createJob(v: LodgedVacancy): Promise<string> {
  const base = process.env.JOBADDER_API_BASE!;
  const res = await fetch(`${base}/jobs`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jobTitle: v.title,
      companyId: v.companyId ?? undefined,
      contactId: v.contactId ?? undefined,
      jobDescription: description(v),
      numberOfJobs: v.positions,
      workTypeId: JOBADDER_IDS.workType[v.workType] || undefined,
      category: JOBADDER_IDS.category[v.industry]
        ? { categoryId: JOBADDER_IDS.category[v.industry], subCategoryId: v.specialty ? JOBADDER_IDS.subCategory[v.specialty] : undefined }
        : undefined,
      location: { name: v.workplace },
      startDate: v.startDate ?? undefined,
      duration: v.duration ?? undefined,
      source: JOBADDER_IDS.jobSource,
      skillTags: v.mustHaves,
    }),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`JobAdder job create failed: ${res.status} ${await res.text()}`);
  const j = (await res.json()) as { jobId: number };
  return String(j.jobId);
}
