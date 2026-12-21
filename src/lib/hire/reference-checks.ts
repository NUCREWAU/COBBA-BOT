export type ReferenceSheet = {
  candidateName: string;
  position: string;
  completedOn: string;
  refereeName: string;
  refereePosition: string;
  company: string;
  contactNumber: string;
  email: string;
  relationship: string;
  employedDates: string;
  responsibilities: string;
  technicalSkills: string;
  problemSolving: string;
  teamwork: string;
  behaviour: string;
  safety: string;
  adjustments: string;
  rehire: string;
  comments: string;
  reliability: string;
  fitness: string;
  procedures: string;
  attitude: string;
  quality: string;
  anythingElse: string;
  leftOnGoodTerms: string;
  leaveReason: string;
};

export type ReferenceAttachment = {
  id: string;
  refereeLabel: string;
  status: string;
  summary: string | null;
  fileUrl: string | null;
  fileName: string | null;
  document: ReferenceSheet | null;
};

type DemoSeed = {
  refereeName: string;
  refereePosition: string;
  company: string;
  contactNumber: string;
  email: string;
  relationship: string;
  employedDates: string;
  completedOn: string;
  responsibilities: string;
  technicalSkills: string;
  problemSolving: string;
  teamwork: string;
  behaviour: string;
  safety: string;
  adjustments: string;
  rehire: string;
  comments: string;
  reliability: string;
  fitness: string;
  procedures: string;
  attitude: string;
  quality: string;
  anythingElse: string;
  leftOnGoodTerms: string;
  leaveReason: string;
};

const DEMO_SHEETS: Record<string, DemoSeed> = {
  r1: {
    refereeName: 'Chris Nguyen',
    refereePosition: 'Shift Manager',
    company: 'Company B',
    contactNumber: '0400 200 101',
    email: 'chris.nguyen@example.com',
    relationship: 'Direct supervisor / Manager',
    employedDates: 'The candidate was employed from 03/02/2020 to 14/11/2025.',
    completedOn: '19/12/2026',
    responsibilities: 'The candidate supervised the crew, ran the shift, and kept the work moving across day and night shift.',
    technicalSkills: 'Chris described the candidate’s technical skills as strong, with consistent crew output across day and night shift.',
    problemSolving: 'The candidate handled short-notice changes calmly and kept the crew on task when the plan changed.',
    teamwork: 'The candidate worked well as part of the crew, took direction from the supervisor, and kept the crew informed.',
    behaviour: 'Behaviour during working hours was appropriate and professional.',
    safety: 'The candidate’s approach to health and safety was excellent. The candidate ran pre-starts and stopped work when a control was missing.',
    adjustments: 'No adjustments were required for the candidate to perform the role.',
    rehire: 'Yes',
    comments: 'Chris strongly recommends the candidate. The candidate ran a calm crew and would be welcome back on the next shutdown.',
    reliability: '5',
    fitness: '5',
    procedures: '5',
    attitude: '5',
    quality: '5',
    anythingElse: 'Chris would welcome the candidate back on the next shutdown.',
    leftOnGoodTerms: 'Yes',
    leaveReason: '',
  },
  r2: {
    refereeName: 'Priya Shah',
    refereePosition: 'Superintendent',
    company: 'Company C',
    contactNumber: '0400 200 102',
    email: 'priya.shah@example.com',
    relationship: 'Direct supervisor / Manager',
    employedDates: 'The candidate was employed from 18/01/2018 to 20/12/2019.',
    completedOn: '19/12/2026',
    responsibilities: 'The candidate carried out the site duties for the role and handed the next supervisor a clear set of notes.',
    technicalSkills: 'Priya described the candidate’s technical skills as strong and suitable for the work they were given.',
    problemSolving: 'The candidate called up issues early and worked through them with the crew.',
    teamwork: 'The candidate worked well with maintenance and the client team, and took direction from the supervisor.',
    behaviour: 'Behaviour during working hours was appropriate and professional.',
    safety: 'The candidate’s approach to health and safety was strong. The candidate followed permits and called up hazards early.',
    adjustments: 'No adjustments were required for the candidate to perform the role.',
    rehire: 'Yes',
    comments: 'Priya would rehire the candidate. The candidate left on good terms when the project closed.',
    reliability: '4',
    fitness: '5',
    procedures: '5',
    attitude: '5',
    quality: '4',
    anythingElse: 'The candidate left when the project closed and would be welcome back.',
    leftOnGoodTerms: 'Yes',
    leaveReason: '',
  },
  r3: {
    refereeName: 'Daniel Okonkwo',
    refereePosition: 'Project Manager',
    company: 'Company D',
    contactNumber: '0400 200 103',
    email: 'daniel.okonkwo@example.com',
    relationship: 'Direct supervisor / Manager',
    employedDates: 'The candidate was employed from 11/03/2019 to 02/08/2024.',
    completedOn: '18/12/2026',
    responsibilities: 'The candidate supervised fit-out work and kept the crew working to the site standard.',
    technicalSkills: 'Daniel described the candidate’s technical skills as strong for a site supervisor role.',
    problemSolving: 'The candidate kept the crew inside the plan and dealt with site issues as they came up.',
    teamwork: 'The candidate was clear with the crew, respectful with the client, and able to take direction.',
    behaviour: 'Behaviour during working hours was appropriate and professional.',
    safety: 'The candidate’s approach to health and safety was strong. The candidate kept the crew inside the permit and isolation rules.',
    adjustments: 'No adjustments were required for the candidate to perform the role.',
    rehire: 'Yes',
    comments: 'Daniel recommends the candidate and considers the candidate ready for a site supervisor role on a 2:1 roster.',
    reliability: '5',
    fitness: '5',
    procedures: '5',
    attitude: '4',
    quality: '4',
    anythingElse: 'The candidate is ready for a site supervisor role on a 2:1 roster.',
    leftOnGoodTerms: 'Yes',
    leaveReason: '',
  },
  r4: {
    refereeName: 'Mia Thompson',
    refereePosition: 'Supervisor',
    company: 'Company E',
    contactNumber: '0400 200 104',
    email: 'mia.thompson@example.com',
    relationship: 'Direct supervisor / Manager',
    employedDates: 'The candidate was employed from 06/06/2016 to 22/02/2019.',
    completedOn: '18/12/2026',
    responsibilities: 'The candidate completed the duties of the role and helped newer starters settle into the crew.',
    technicalSkills: 'Mia described the candidate’s technical skills as good, with quality kept within the job specification.',
    problemSolving: 'The candidate raised issues that needed a decision and followed the direction that was given.',
    teamwork: 'The candidate worked as part of the team, took direction, and helped newer starters settle in.',
    behaviour: 'Behaviour during working hours was appropriate and professional. There were no conduct issues during the placement.',
    safety: 'The candidate’s approach to health and safety was good. The candidate wore the required PPE and raised near misses.',
    adjustments: 'No adjustments were required for the candidate to perform the role.',
    rehire: 'Yes',
    comments: 'Mia would rehire the candidate. There were no conduct issues during the placement.',
    reliability: '4',
    fitness: '4',
    procedures: '4',
    attitude: '5',
    quality: '4',
    anythingElse: 'There were no conduct issues during the placement.',
    leftOnGoodTerms: 'Yes',
    leaveReason: '',
  },
  r5: {
    refereeName: 'Luke Barrett',
    refereePosition: 'Leading Hand',
    company: 'Company F',
    contactNumber: '0400 200 105',
    email: 'luke.barrett@example.com',
    relationship: 'Leading hand',
    employedDates: 'The candidate was employed from 15/04/2021 to 30/09/2025.',
    completedOn: '20/12/2026',
    responsibilities: 'The candidate carried out trade work on an 8:6 roster and helped the crew finish the work on time.',
    technicalSkills: 'Luke described the candidate as a capable fitter whose trade work passed inspection without rework.',
    problemSolving: 'The candidate took direction and helped the crew work through the tasks in front of them.',
    teamwork: 'The candidate worked as part of the team, took direction from the leading hand, and helped the crew finish on time.',
    behaviour: 'Behaviour during working hours was appropriate and professional.',
    safety: 'The candidate’s approach to health and safety was strong. The candidate followed isolation and hot-work permits.',
    adjustments: 'No adjustments were required for the candidate to perform the role.',
    rehire: 'Yes',
    comments: 'Luke would welcome the candidate back on the next campaign.',
    reliability: '5',
    fitness: '5',
    procedures: '5',
    attitude: '4',
    quality: '5',
    anythingElse: 'The candidate would be welcome back on the next campaign.',
    leftOnGoodTerms: 'Yes',
    leaveReason: '',
  },
  r7: {
    refereeName: 'Hannah Cole',
    refereePosition: 'Supervisor',
    company: 'Company H',
    contactNumber: '0400 200 107',
    email: 'hannah.cole@example.com',
    relationship: 'Direct supervisor / Manager',
    employedDates: 'The candidate was employed from 09/09/2017 to 01/05/2023.',
    completedOn: '17/12/2026',
    responsibilities: 'The candidate carried out the duties of the role once the task had been explained.',
    technicalSkills: 'Hannah described the candidate’s technical skills as meeting the required standard for the role.',
    problemSolving: 'The candidate followed the task once it was explained and asked when something was unclear.',
    teamwork: 'The candidate worked with the crew and took direction from the supervisor.',
    behaviour: 'Behaviour during working hours was generally appropriate and professional.',
    safety: 'The candidate’s approach to health and safety was good. The candidate followed site rules once the task was explained.',
    adjustments: 'No adjustments were required for the candidate to perform the role.',
    rehire: 'Maybe',
    comments: 'Hannah completed the reference. One answer still needs a person to review it before interview.',
    reliability: '3',
    fitness: '4',
    procedures: '3',
    attitude: '3',
    quality: '3',
    anythingElse: 'One answer still needs a person to review it before interview.',
    leftOnGoodTerms: 'Yes',
    leaveReason: '',
  },
};

export const REFERENCE_QUESTIONS = [
  { key: 'employedDates', label: 'Can you please confirm the dates they were employed?' },
  { key: 'responsibilities', label: 'What were the applicant\'s job responsibilities when they were working with you in this role?' },
  { key: 'technicalSkills', label: 'How would you describe the applicant\'s technical skills?' },
  { key: 'problemSolving', label: 'How would you rate the applicant\'s problem-solving skills?' },
  { key: 'teamwork', label: 'Was the applicant able to work as part of a team and take direction from their supervisor?' },
  { key: 'behaviour', label: 'Was the applicant\'s behaviour during their working hours appropriate and professional?' },
  { key: 'safety', label: 'How was the applicant\'s approach to health and safety?' },
  { key: 'adjustments', label: 'Were there any adjustments that needed to be made to assist the worker in their physical capacity to perform the role?' },
  { key: 'rehire', label: 'Would you rehire this applicant in the future?' },
  { key: 'comments', label: 'Any comments?' },
] as const;

export const REFERENCE_RATINGS = [
  { key: 'reliability', label: 'Reliability and attendance' },
  { key: 'fitness', label: 'Fitness for duty, drug and alcohol compliance' },
  { key: 'procedures', label: 'Following site procedures and permits' },
  { key: 'attitude', label: 'Attitude and communication' },
  { key: 'quality', label: 'Quality of work' },
] as const;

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
    refereeName: title || cleaned || 'Referee',
    refereePosition: title || 'Supervisor',
    company: company || 'The referee’s company',
    relationship: /leading hand/i.test(cleaned) ? 'Leading hand' : 'Direct supervisor / Manager',
  };
}

function sentence(value: string) {
  const text = value.trim().replace(/\.$/, '');
  return text ? `${text[0].toUpperCase()}${text.slice(1)}.` : '';
}

function fallbackSheet(input: {
  candidateName: string;
  role: string;
  refereeLabel: string;
  summary: string | null;
  verifiedOn: string;
}): ReferenceSheet {
  const parts = splitRefereeLabel(input.refereeLabel);
  const note = input.summary ? sentence(input.summary) : 'The referee completed this reference check.';
  const rehire = /maybe/i.test(input.summary ?? '') ? 'Maybe' : 'Yes';
  return {
    candidateName: input.candidateName,
    position: input.role,
    completedOn: input.verifiedOn,
    refereeName: parts.refereeName,
    refereePosition: parts.refereePosition,
    company: parts.company,
    contactNumber: 'Provided to the referee',
    email: 'Provided to the referee',
    relationship: parts.relationship,
    employedDates: 'The referee confirmed the dates the candidate was employed.',
    responsibilities: 'The referee confirmed the duties the candidate carried out in the role.',
    technicalSkills: 'The referee described the candidate’s technical skills as suitable for the role.',
    problemSolving: 'The referee confirmed the candidate could work through the problems that came up in the role.',
    teamwork: 'The candidate was able to work as part of a team and take direction from the supervisor.',
    behaviour: 'The referee confirmed the candidate’s behaviour during working hours was appropriate and professional.',
    safety: 'The referee confirmed the candidate followed the site’s health and safety requirements.',
    adjustments: 'The referee did not report any adjustments that were required for the candidate to perform the role.',
    rehire,
    comments: note,
    reliability: '4',
    fitness: '4',
    procedures: '4',
    attitude: '4',
    quality: '4',
    anythingElse: note,
    leftOnGoodTerms: 'Yes',
    leaveReason: '',
  };
}

function sheetFromSeed(seed: DemoSeed, candidateName: string, role: string): ReferenceSheet {
  return { ...seed, candidateName, position: role };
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
  const seed = DEMO_SHEETS[input.id];
  const verifiedOn = input.verifiedOn || seed?.completedOn || '21/12/2026';
  const viewable = input.status === 'done' || Boolean(fileUrl);
  const document = !viewable || fileUrl
    ? null
    : seed
      ? sheetFromSeed(seed, input.candidateName, input.role)
      : fallbackSheet({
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
