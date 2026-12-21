export type ReferenceAssessment = { label: string; value: string };

export type ReferenceDocument = {
  candidateName: string;
  role: string;
  refereeName: string;
  refereeTitle: string;
  relationship: string;
  employmentDates: string;
  verifiedOn: string;
  assessments: ReferenceAssessment[];
  notes: string;
};

export type ReferenceAttachment = {
  id: string;
  refereeLabel: string;
  status: string;
  summary: string | null;
  fileUrl: string | null;
  fileName: string | null;
  document: ReferenceDocument | null;
};

type DemoCheck = Omit<ReferenceDocument, 'candidateName' | 'role'>;

const DEMO_CHECKS: Record<string, DemoCheck> = {
  r1: {
    refereeName: 'Chris Nguyen',
    refereeTitle: 'Shift Manager, Company B',
    relationship: 'Direct supervisor / Manager',
    employmentDates: '03/02/2020 – 14/11/2025',
    verifiedOn: '19/12/2026',
    assessments: [
      { label: 'Safety', value: 'Excellent. Ran pre-starts and stopped work when a control was missing.' },
      { label: 'Reliability', value: 'Excellent. On time for every swing and covered short-notice changes.' },
      { label: 'Workmanship', value: 'Strong. Crew output stayed consistent across day and night shift.' },
      { label: 'Teamwork', value: 'Strong. Took direction well and kept the crew informed.' },
      { label: 'Rehire eligibility', value: 'Yes' },
    ],
    notes: 'Strongly recommends. Jordan ran a calm crew and would be welcome back on the next shutdown.',
  },
  r2: {
    refereeName: 'Priya Shah',
    refereeTitle: 'Superintendent, Company C',
    relationship: 'Direct supervisor / Manager',
    employmentDates: '18/01/2018 – 20/12/2019',
    verifiedOn: '19/12/2026',
    assessments: [
      { label: 'Safety', value: 'Strong. Followed permits and called up hazards early.' },
      { label: 'Reliability', value: 'Strong. Attendance was consistent across the roster.' },
      { label: 'Workmanship', value: 'Strong. Finished handover notes the next supervisor could use.' },
      { label: 'Teamwork', value: 'Strong. Worked well with maintenance and the client team.' },
      { label: 'Rehire eligibility', value: 'Yes' },
    ],
    notes: 'Would rehire. Left on good terms when the project closed.',
  },
  r3: {
    refereeName: 'Daniel Okonkwo',
    refereeTitle: 'Project Manager, Company D',
    relationship: 'Direct supervisor / Manager',
    employmentDates: '11/03/2019 – 02/08/2024',
    verifiedOn: '18/12/2026',
    assessments: [
      { label: 'Safety', value: 'Strong. Kept the crew inside the permit and isolation rules.' },
      { label: 'Reliability', value: 'Strong. Rarely missed a swing and gave notice for leave.' },
      { label: 'Workmanship', value: 'Strong. Supervised fit-out work to the site standard.' },
      { label: 'Teamwork', value: 'Good. Clear with the crew and respectful with the client.' },
      { label: 'Rehire eligibility', value: 'Yes' },
    ],
    notes: 'Recommends. Sam is ready for a site supervisor role on a 2:1 roster.',
  },
  r4: {
    refereeName: 'Mia Thompson',
    refereeTitle: 'Supervisor, Company E',
    relationship: 'Direct supervisor / Manager',
    employmentDates: '06/06/2016 – 22/02/2019',
    verifiedOn: '18/12/2026',
    assessments: [
      { label: 'Safety', value: 'Good. Wore the required PPE and raised near misses.' },
      { label: 'Reliability', value: 'Strong. Turned up ready for each rostered swing.' },
      { label: 'Workmanship', value: 'Good. Quality stayed within the job specification.' },
      { label: 'Teamwork', value: 'Strong. Helped newer starters settle into the crew.' },
      { label: 'Rehire eligibility', value: 'Yes' },
    ],
    notes: 'Would rehire. No conduct issues during the placement.',
  },
  r5: {
    refereeName: 'Luke Barrett',
    refereeTitle: 'Leading Hand, Company F',
    relationship: 'Leading hand',
    employmentDates: '15/04/2021 – 30/09/2025',
    verifiedOn: '20/12/2026',
    assessments: [
      { label: 'Safety', value: 'Strong. Followed isolation and hot-work permits.' },
      { label: 'Reliability', value: 'Strong. Reliable on an 8:6 roster.' },
      { label: 'Workmanship', value: 'Strong. Trade work passed inspection without rework.' },
      { label: 'Teamwork', value: 'Good. Took direction and helped the crew finish on time.' },
      { label: 'Rehire eligibility', value: 'Yes' },
    ],
    notes: 'Alex is a capable fitter and would be welcome back on the next campaign.',
  },
  r7: {
    refereeName: 'Hannah Cole',
    refereeTitle: 'Supervisor, Company H',
    relationship: 'Direct supervisor / Manager',
    employmentDates: '09/09/2017 – 01/05/2023',
    verifiedOn: '17/12/2026',
    assessments: [
      { label: 'Safety', value: 'Good. Followed site rules once the task was explained.' },
      { label: 'Reliability', value: 'Good. Attendance was acceptable across the placement.' },
      { label: 'Workmanship', value: 'Good. Work met the required standard.' },
      { label: 'Teamwork', value: 'Good. Worked with the crew and took direction.' },
      { label: 'Rehire eligibility', value: 'Maybe' },
    ],
    notes: 'Reference completed. One form answer still needs a person to review it before interview.',
  },
};

export function safeReferenceFileUrl(value: string | null | undefined) {
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.toString();
  } catch {
    return null;
  }
  return null;
}

function splitRefereeLabel(label: string) {
  const cleaned = label.replace(/^Referee\s*\d+\s*·\s*/i, '').trim();
  const [title, company] = cleaned.split(',').map((part) => part.trim());
  return {
    refereeTitle: company ? `${title}, ${company}` : cleaned || label,
    relationship: /leading hand/i.test(cleaned) ? 'Leading hand' : 'Direct supervisor / Manager',
  };
}

function fallbackDocument(input: {
  candidateName: string;
  role: string;
  refereeLabel: string;
  summary: string | null;
  verifiedOn: string;
}): ReferenceDocument {
  const parts = splitRefereeLabel(input.refereeLabel);
  const rehire = /rehire/i.test(input.summary ?? '') ? 'Yes' : /recommend/i.test(input.summary ?? '') ? 'Yes' : 'Confirmed by the referee';
  return {
    candidateName: input.candidateName,
    role: input.role,
    refereeName: parts.refereeTitle,
    refereeTitle: parts.refereeTitle,
    relationship: parts.relationship,
    employmentDates: 'Confirmed by the referee',
    verifiedOn: input.verifiedOn,
    assessments: [
      { label: 'Safety', value: 'Confirmed by the referee' },
      { label: 'Reliability', value: 'Confirmed by the referee' },
      { label: 'Workmanship', value: 'Confirmed by the referee' },
      { label: 'Teamwork', value: 'Confirmed by the referee' },
      { label: 'Rehire eligibility', value: rehire },
    ],
    notes: input.summary ? `${input.summary[0].toUpperCase()}${input.summary.slice(1)}.` : 'The referee completed this reference check.',
  };
}

export function referenceAttachment(input: {
  id: string;
  refereeLabel: string;
  status: string;
  summary: string | null;
  fileUrl?: string | null;
  fileName?: string | null;
  candidateName: string;
  role: string;
  verifiedOn?: string;
}): ReferenceAttachment {
  const fileUrl = safeReferenceFileUrl(input.fileUrl);
  const demo = DEMO_CHECKS[input.id];
  const verifiedOn = input.verifiedOn || '21/12/2026';
  const viewable = input.status === 'done' || Boolean(fileUrl);
  const document = !viewable || fileUrl
    ? null
    : demo
      ? { ...demo, candidateName: input.candidateName, role: input.role }
      : fallbackDocument({
        candidateName: input.candidateName,
        role: input.role,
        refereeLabel: input.refereeLabel,
        summary: input.summary,
        verifiedOn,
      });
  return {
    id: input.id,
    refereeLabel: input.refereeLabel,
    status: input.status,
    summary: input.summary,
    fileUrl,
    fileName: input.fileName?.trim() || (fileUrl ? 'Reference check.pdf' : null),
    document,
  };
}

export function referenceIsViewable(attachment: ReferenceAttachment) {
  return Boolean(attachment.fileUrl || attachment.document);
}
