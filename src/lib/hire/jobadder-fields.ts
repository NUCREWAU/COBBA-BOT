/**
 * NUCREW JobAdder field values, inspected on au6.jobadder.com on 21/12/2026.
 * LodgeForm and the JobAdder client both import this file so dropdowns and the API payload stay aligned.
 */

export type JobAdderWorkTypeKey = 'permanent' | 'contract' | 'temp' | 'casual';
export type JobAdderSalaryType = 'PerYear' | 'PerHour' | 'PerDay' | 'PerWeek' | 'PerMonth';

export const JOBADDER_WORK_TYPES: Record<JobAdderWorkTypeKey, { id: number; label: string; defaultSalaryType: JobAdderSalaryType }> = {
  permanent: { id: 6445, label: 'Permanent', defaultSalaryType: 'PerYear' },
  contract: { id: 6446, label: 'Contract', defaultSalaryType: 'PerHour' },
  temp: { id: 6447, label: 'Temp', defaultSalaryType: 'PerHour' },
  casual: { id: 6448, label: 'Casual', defaultSalaryType: 'PerHour' },
};

export const JOBADDER_SALARY_TYPES: Record<JobAdderSalaryType, string> = {
  PerYear: 'Annual Salary',
  PerHour: 'Hourly Rate',
  PerDay: 'Daily Rate',
  PerWeek: 'Weekly Rate',
  PerMonth: 'Monthly Rate',
};

export const JOBADDER_DEFAULT_LOCATION_ID = 65404; // Perth

export const JOBADDER_LOCATIONS = [
  {
    group: 'Australia',
    locations: [
      { id: 65397, label: 'Sydney' },
      { id: 65398, label: 'NSW Other' },
      { id: 65399, label: 'Melbourne' },
      { id: 65400, label: 'VIC Other' },
      { id: 65401, label: 'Brisbane' },
      { id: 65402, label: 'Gold Coast' },
      { id: 65403, label: 'QLD Other' },
      { id: 65404, label: 'Perth' },
      { id: 65405, label: 'WA Other' },
      { id: 65406, label: 'Adelaide' },
      { id: 65407, label: 'SA Other' },
      { id: 65408, label: 'Hobart' },
      { id: 65409, label: 'TAS Other' },
      { id: 65410, label: 'ACT' },
      { id: 65411, label: 'Northern Territory' },
    ],
  },
  {
    group: 'New Zealand',
    locations: [
      { id: 65381, label: 'All New Zealand' },
      { id: 65382, label: 'Auckland' },
      { id: 65383, label: 'Northland' },
      { id: 65384, label: 'Waikato' },
      { id: 65385, label: 'Bay of Plenty' },
      { id: 65386, label: 'Gisborne' },
      { id: 65387, label: 'Hawkes Bay' },
      { id: 65388, label: 'Taranaki' },
      { id: 65389, label: 'Manawatu' },
      { id: 65390, label: 'Wellington' },
      { id: 65391, label: 'Tasman' },
      { id: 65392, label: 'Marlborough' },
      { id: 65393, label: 'Canterbury' },
      { id: 65394, label: 'Otago' },
      { id: 65395, label: 'West Coast' },
      { id: 65396, label: 'Southland' },
    ],
  },
] as const;

export type JobAdderSubCategory = { id: number; label: string };
export type JobAdderCategory = { id: number; label: string; subCategories: JobAdderSubCategory[] };

export const JOBADDER_CATEGORIES: JobAdderCategory[] = [
  {
    id: 44536, label: 'Accounting',
    subCategories: [
      { id: 803128, label: 'Accountant - Chartered / CPA' },
      { id: 803129, label: 'Accountant - Cost' },
      { id: 803130, label: 'Accountant - Credit & Risk' },
      { id: 803131, label: 'Accountant - Financial' },
      { id: 803132, label: 'Accountant - Forensic / Advisory' },
      { id: 803133, label: 'Accountant - Payroll' },
      { id: 803143, label: 'Accountant - Systems' },
      { id: 803144, label: 'Accountant - Tax' },
      { id: 803145, label: 'Accountant - Treasury' },
      { id: 803146, label: 'Accounts Clerk' },
      { id: 803147, label: 'Accounts Payable' },
      { id: 803148, label: 'Accounts Receivable' },
      { id: 803137, label: 'Administration' },
      { id: 803138, label: 'Auditor / Professional Services' },
      { id: 803139, label: 'Bookkeeper' },
      { id: 803140, label: 'Consulting / Business Services' },
      { id: 803141, label: 'Finance Manager' },
      { id: 803142, label: 'Financial Controller' },
      { id: 803134, label: 'Insolvency Practitioner' },
      { id: 803135, label: 'Management Accountant' },
      { id: 803136, label: 'Purchasing / Inventory' },
    ],
  },
  {
    id: 44537, label: 'Admin / Secretarial / Office Support',
    subCategories: [
      { id: 803149, label: 'Administration' },
      { id: 803150, label: 'Contracts Administrator' },
      { id: 803151, label: 'Data Entry Clerk' },
      { id: 803152, label: 'Executive Assistant' },
      { id: 803153, label: 'Office Junior / Assistant' },
      { id: 803154, label: 'Office Manager' },
      { id: 803155, label: 'Personal Assistant' },
      { id: 803156, label: 'Receptionist' },
      { id: 803157, label: 'Secretary' },
      { id: 803158, label: 'Other' },
    ],
  },
  {
    id: 44538, label: 'Advertising / Media / Publishing',
    subCategories: [
      { id: 803159, label: 'Account Manager' },
      { id: 803160, label: 'Advertising - Creative Services' },
      { id: 803161, label: 'Advertising Specialist' },
      { id: 803162, label: 'Journalism / Copywriter' },
      { id: 803163, label: 'Publishing' },
    ],
  },
  {
    id: 44539, label: 'Agribusiness & Farming',
    subCategories: [
      { id: 803164, label: 'Agribusiness Manager' },
      { id: 803165, label: 'Agronomist' },
      { id: 803166, label: 'Aquiculture / Fish Farmer' },
      { id: 803167, label: 'Farmer / Farm Hand' },
      { id: 803168, label: 'Forestry Planner / Modeller' },
      { id: 803169, label: 'Grower' },
      { id: 803170, label: 'Picker' },
      { id: 803171, label: 'Viticulture' },
    ],
  },
  {
    id: 44540, label: 'Architecture & Interior Design',
    subCategories: [
      { id: 803172, label: 'Architect' },
      { id: 803173, label: 'CAD / Draftsperson' },
      { id: 803174, label: 'Interior Designer' },
      { id: 803175, label: 'Landscape Architect' },
      { id: 803176, label: 'Lighting Specialist' },
      { id: 803177, label: 'Project Manager' },
      { id: 803178, label: 'Technician' },
    ],
  },
  {
    id: 44541, label: 'Arts & Entertainment',
    subCategories: [
      { id: 803179, label: 'Actors / Dancers / Singers' },
      { id: 803180, label: 'Animation / Cartoonist' },
      { id: 803181, label: 'Artist / Painter' },
      { id: 803182, label: 'Illustration' },
      { id: 803183, label: 'Museum' },
      { id: 803184, label: 'Musician' },
      { id: 803185, label: 'Photography' },
      { id: 803186, label: 'Producer' },
      { id: 803187, label: 'TV / Film / Radio' },
      { id: 803188, label: 'Other' },
    ],
  },
  {
    id: 44542, label: 'Banking & Finance',
    subCategories: [
      { id: 803189, label: 'Analyst' },
      { id: 803190, label: 'Bank Officer / Teller' },
      { id: 803191, label: 'Banking - Compliance' },
      { id: 803192, label: 'Business & Corporate Banking' },
      { id: 803193, label: 'Client Services' },
      { id: 803194, label: 'Credit & Collections' },
      { id: 803200, label: 'Financial Planning' },
      { id: 803201, label: 'Funds Management' },
      { id: 803202, label: 'Investment Banking' },
      { id: 803203, label: 'Manager' },
      { id: 803204, label: 'Mortgages / Lending' },
      { id: 803205, label: 'Retail / Consumer Banking' },
      { id: 803195, label: 'Settlements' },
      { id: 803196, label: 'Stock Broking' },
      { id: 803197, label: 'Superannuation' },
      { id: 803198, label: 'Treasury and/or Risk Specialist' },
      { id: 803199, label: 'Other' },
    ],
  },
  {
    id: 44543, label: 'Building & Construction',
    subCategories: [
      { id: 803206, label: 'Building Services' },
      { id: 803207, label: 'Construction Manager' },
      { id: 803208, label: 'Contracts Manager' },
      { id: 803209, label: 'Demolition & Excavation' },
      { id: 803210, label: 'Driver / Operator' },
      { id: 803211, label: 'Estimating' },
      { id: 803215, label: 'Foreperson / Supervisor' },
      { id: 803216, label: 'Labourer' },
      { id: 803217, label: 'OH & S' },
      { id: 803218, label: 'Planning' },
      { id: 803219, label: 'Project Management' },
      { id: 803220, label: 'Property Developer' },
      { id: 803212, label: 'Site Manager' },
      { id: 803213, label: 'Surveying' },
      { id: 803214, label: 'Other' },
    ],
  },
  {
    id: 44544, label: 'Call Centre & Customer Service',
    subCategories: [
      { id: 803221, label: 'Call Center Operator' },
      { id: 803222, label: 'Call Centre - Inbound' },
      { id: 803223, label: 'Call Centre - Outbound' },
      { id: 803224, label: 'Customer Service' },
      { id: 803225, label: 'Manager' },
      { id: 803226, label: 'Team Leader' },
      { id: 803227, label: 'Telemarketing' },
    ],
  },
  {
    id: 44545, label: 'Defence / Emergency / Security',
    subCategories: [
      { id: 803228, label: 'Army / Navy / Air Force' },
      { id: 803229, label: 'Correctional Services' },
      { id: 803230, label: 'Crowd Control' },
      { id: 803231, label: 'Emergency Services' },
      { id: 803232, label: 'Police / Fire / Ambulance' },
      { id: 803233, label: 'Security Guards / Officers' },
      { id: 803234, label: 'Security - Other' },
    ],
  },
  {
    id: 44546, label: 'Education & Child Care',
    subCategories: [
      { id: 803235, label: 'Au Pair / Nanny' },
      { id: 803236, label: 'Childcare' },
      { id: 803237, label: 'Early Childhood - Other' },
      { id: 803238, label: 'Languages / Translator' },
      { id: 803239, label: 'Lecturer / Professor' },
      { id: 803240, label: 'Library' },
      { id: 803244, label: 'Primary - Other' },
      { id: 803245, label: 'Primary - Teachers' },
      { id: 803246, label: 'Principal' },
      { id: 803247, label: 'Research' },
      { id: 803248, label: 'Secondary - Other' },
      { id: 803249, label: 'Secondary - Teachers' },
      { id: 803241, label: 'Student Services' },
      { id: 803242, label: 'Tutor' },
      { id: 803243, label: 'University - Other' },
    ],
  },
  {
    id: 44547, label: 'Engineering',
    subCategories: [
      { id: 803263, label: 'Aeronautics' },
      { id: 803264, label: 'Automotive' },
      { id: 803265, label: 'Building Services' },
      { id: 803266, label: 'CAD / CAE' },
      { id: 803267, label: 'Chemical / Process' },
      { id: 803257, label: 'Civil / Structural / Design' },
      { id: 803258, label: 'Electrical' },
      { id: 803259, label: 'Environmental' },
      { id: 803260, label: 'Field' },
      { id: 803261, label: 'Industrial' },
      { id: 803262, label: 'Maintenance' },
      { id: 803251, label: 'Management' },
      { id: 803252, label: 'Mechanical' },
      { id: 803253, label: 'Project Management' },
      { id: 803254, label: 'Surveyor' },
      { id: 803255, label: 'Systems' },
      { id: 803256, label: 'Water & Waste' },
      { id: 803250, label: 'Engineering - Other' },
    ],
  },
  {
    id: 44548, label: 'Executive Management',
    subCategories: [
      { id: 803277, label: 'Chairman' },
      { id: 803278, label: 'CEO' },
      { id: 803279, label: 'CFO' },
      { id: 803271, label: 'CIO' },
      { id: 803272, label: 'COO' },
      { id: 803273, label: 'Company Secretary' },
      { id: 803274, label: 'Director' },
      { id: 803275, label: 'Finance Director (FD)' },
      { id: 803276, label: 'General Manager' },
      { id: 803268, label: 'Managing Director' },
      { id: 803269, label: 'Partner' },
      { id: 803270, label: 'Other' },
    ],
  },
  {
    id: 44549, label: 'Government / Local Government',
    subCategories: [
      { id: 803280, label: 'Federal' },
      { id: 803281, label: 'Local' },
      { id: 803282, label: 'State' },
    ],
  },
  { id: 44550, label: 'Graduates', subCategories: [] },
  { id: 44551, label: 'Healthcare & Medicine', subCategories: [] },
  { id: 44552, label: 'Hospitality / Travel / Tourism', subCategories: [] },
  { id: 44553, label: 'Hr & Recruitment', subCategories: [] },
  { id: 44554, label: 'Insurance', subCategories: [] },
  { id: 44555, label: 'IT & Telecomms', subCategories: [] },
  { id: 44556, label: 'Legal', subCategories: [] },
  {
    id: 44557, label: 'Manufacturing',
    subCategories: [
      { id: 803440, label: 'Assembly Line / Assembler' },
      { id: 803441, label: 'Engineer' },
      { id: 803442, label: 'Fitting / Machining' },
      { id: 803443, label: 'Industrial Design' },
      { id: 803444, label: 'Machinery / Tool Operation' },
      { id: 803445, label: 'Management / Supervisor' },
      { id: 803452, label: 'Manufacturing Consultant' },
      { id: 803453, label: 'Packer / Filler' },
      { id: 803454, label: 'Planning' },
      { id: 803455, label: 'Plant Management' },
      { id: 803456, label: 'Process Work' },
      { id: 803457, label: 'Production Worker' },
      { id: 803446, label: 'Purchasing / Procurement' },
      { id: 803447, label: 'QA' },
      { id: 803448, label: 'Research & Development' },
      { id: 803449, label: 'Stores & Warehousing' },
      { id: 803450, label: 'Toolmaker' },
      { id: 803451, label: 'Other' },
    ],
  },
  { id: 44558, label: 'Marketing / PR / Events', subCategories: [] },
  {
    id: 44559, label: 'Mining / Oil & Gas / Utilities',
    subCategories: [
      { id: 803478, label: 'Drilling & Blast' },
      { id: 803479, label: 'Engineering & Maintenance' },
      { id: 803480, label: 'Exploration' },
      { id: 803481, label: 'Geoscience' },
      { id: 803482, label: 'Labourer' },
      { id: 803483, label: 'Manager / Supervisor' },
      { id: 803484, label: 'Mineral Processing' },
      { id: 803485, label: 'Production' },
      { id: 803486, label: 'Utilities' },
      { id: 803487, label: 'Other' },
    ],
  },
  { id: 44560, label: 'Multimedia / Design / New Media', subCategories: [] },
  { id: 44561, label: 'Real Estate & Property', subCategories: [] },
  { id: 44562, label: 'Retail', subCategories: [] },
  { id: 44563, label: 'Sales & Account Management', subCategories: [] },
  { id: 44564, label: 'Science & Biotechnology', subCategories: [] },
  { id: 44565, label: 'Sport & Recreation', subCategories: [] },
  {
    id: 44566, label: 'Trades & Services',
    subCategories: [
      { id: 803543, label: 'Aircon / Refrigeration' },
      { id: 803544, label: 'Apprentice / Trainee' },
      { id: 803545, label: 'Baker' },
      { id: 803546, label: 'Beauty Therapist' },
      { id: 803547, label: 'Boat / Marine Specialist' },
      { id: 803548, label: 'Boilermaker' },
      { id: 803572, label: 'Bricklayer' },
      { id: 803573, label: 'Builder' },
      { id: 803574, label: 'Butcher' },
      { id: 803575, label: 'Carpenter / Cabinet Maker' },
      { id: 803576, label: 'Carpet Fitter' },
      { id: 803577, label: 'Catering / Beverage' },
      { id: 803566, label: 'Chef' },
      { id: 803567, label: 'Cleaner' },
      { id: 803568, label: 'Concrete / Formwork' },
      { id: 803569, label: 'Courier' },
      { id: 803570, label: 'Demolition / Excavation' },
      { id: 803571, label: 'Electrician' },
      { id: 803560, label: 'Floristry' },
      { id: 803561, label: 'Funeral Services' },
      { id: 803562, label: 'Gardener / Landscaper' },
      { id: 803563, label: 'Glazier' },
      { id: 803564, label: 'Hair Dresser' },
      { id: 803565, label: 'Labourer' },
      { id: 803554, label: 'Maintenance / Handypeople' },
      { id: 803555, label: 'Mechanic / Automotive' },
      { id: 803556, label: 'Painting' },
      { id: 803557, label: 'Pest Control' },
      { id: 803558, label: 'Plumbing' },
      { id: 803559, label: 'Printing' },
      { id: 803549, label: 'Removalist' },
      { id: 803550, label: 'Technician' },
      { id: 803551, label: 'Welder / Metalworker' },
      { id: 803552, label: 'Services - Other' },
      { id: 803553, label: 'Trades - Other' },
    ],
  },
  {
    id: 44567, label: 'Transport / Logistics / Drivers',
    subCategories: [
      { id: 803578, label: 'Administration' },
      { id: 803579, label: 'Aviation' },
      { id: 803580, label: 'Customs' },
      { id: 803581, label: 'Driver' },
      { id: 803582, label: 'Fleet Management' },
      { id: 803583, label: 'Freight Forwarding / Shipping' },
      { id: 803589, label: 'Importer / Exporter' },
      { id: 803590, label: 'Management' },
      { id: 803591, label: 'Operations' },
      { id: 803592, label: 'Planning' },
      { id: 803593, label: 'Purchasing' },
      { id: 803594, label: 'Stevedoring' },
      { id: 803584, label: 'Support / Customer Service' },
      { id: 803585, label: 'Transport' },
      { id: 803586, label: 'Warehouse & Distribution' },
      { id: 803587, label: 'Logistics - Other' },
      { id: 803588, label: 'Supply Chain - Other' },
    ],
  },
  { id: 44568, label: 'Volunteer / Charity / Community', subCategories: [] },
];

export const JOBADDER_STATUSES = [
  { id: 10755, label: 'Open' },
  { id: 10756, label: 'Filled by us' },
  { id: 10757, label: 'Filled by competitor' },
  { id: 10761, label: 'Filled by client' },
  { id: 10758, label: 'On hold' },
  { id: 10759, label: 'Withdrawn by client' },
  { id: 10760, label: 'Withdrawn by us' },
] as const;

export const JOBADDER_OPEN_STATUS_ID = 10755;

export const JOBADDER_SOURCES = [
  'Existing client',
  'Client referral',
  'Staff referral',
  'Job ad',
  'Business Development',
  'Marketing',
  'Candidate referral',
] as const;

/**
 * IT should add 'Cobba Hire' in JobAdder Admin → Job Sources, then set
 * JOBADDER_JOB_SOURCE="Cobba Hire". Until that source exists, jobs use Existing client.
 */
export function jobAdderSource() {
  return process.env.JOBADDER_JOB_SOURCE || 'Existing client';
}

export const JOBADDER_RECRUITERS = [
  { id: 33592, label: 'Nate Edwards', default: true },
  { id: 21708, label: 'Matthew Spurling' },
  { id: 21707, label: 'Tim Radcliffe' },
  { id: 34178, label: 'Dustine Roxas' },
  { id: 32572, label: 'Jane Ligeralde' },
  { id: 32255, label: 'Katie Truphet' },
  { id: 32256, label: 'Kimberly Tolentino' },
  { id: 33498, label: 'Gemma Andrews' },
  { id: 33497, label: 'Thomas Cathcart' },
  { id: 24365, label: 'Faye Jiongco' },
  { id: 25915, label: 'Justin Licsi' },
] as const;

export const JOBADDER_DEFAULT_RECRUITER_ID = 33592;

/** Real JobAdder IDs used by createJob(). No placeholder zeros. */
export const JOBADDER_IDS = {
  workType: {
    permanent: JOBADDER_WORK_TYPES.permanent.id,
    contract: JOBADDER_WORK_TYPES.contract.id,
    temp: JOBADDER_WORK_TYPES.temp.id,
    casual: JOBADDER_WORK_TYPES.casual.id,
  },
  category: Object.fromEntries(JOBADDER_CATEGORIES.map((c) => [c.label, c.id])) as Record<string, number>,
  location: Object.fromEntries(JOBADDER_LOCATIONS.flatMap((g) => g.locations.map((l) => [l.label, l.id]))) as Record<string, number>,
  status: Object.fromEntries(JOBADDER_STATUSES.map((s) => [s.label, s.id])) as Record<string, number>,
  recruiter: Object.fromEntries(JOBADDER_RECRUITERS.map((r) => [r.label, r.id])) as Record<string, number>,
};

export function findCategory(label: string) {
  return JOBADDER_CATEGORIES.find((c) => c.label === label);
}

export function findSubCategory(categoryLabel: string, specialty?: string | null) {
  if (!specialty) return undefined;
  return findCategory(categoryLabel)?.subCategories.find((s) => s.label === specialty);
}

export function isLocationId(id: number) {
  return JOBADDER_LOCATIONS.some((g) => g.locations.some((l) => l.id === id));
}

export function defaultRecruiterId() {
  const raw = process.env.JOBADDER_DEFAULT_RECRUITER_ID;
  if (!raw) return JOBADDER_DEFAULT_RECRUITER_ID;
  const id = Number(raw);
  return JOBADDER_RECRUITERS.some((r) => r.id === id) ? id : JOBADDER_DEFAULT_RECRUITER_ID;
}
