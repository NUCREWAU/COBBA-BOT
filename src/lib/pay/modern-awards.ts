/**
 * Adult Modern Award minima for the Cobba Pay compliance check.
 * FY 2026–27 hourly rates are the consolidated award minima from the first full pay period
 * on or after 1 July 2026 (Annual Wage Review 2026, modern award wages +4.75%).
 * Casual is the minimum hourly rate plus the 25% casual loading, rounded to the cent.
 * All-purpose allowances are not included. NUCREW reviews the figures each 1 July on Pay rates.
 */

export const AWARD_WAGE_BASIS =
  'Fair Work Commission Annual Wage Review. FY 2026–27 rates apply from the first full pay period on or after 1 July 2026 (modern award wages +4.75%). FY 2025–26 rates apply from 1 July 2025. Casual rates are the adult minimum hourly rate plus the 25% casual loading, rounded to the cent, and exclude extra all-purpose allowances.';

export type AwardRates = { base: number; casual: number };

export type AwardClassification = {
  id: string;
  name: string;
  rates: { '2026-27': AwardRates; '2025-26': AwardRates };
};

export type ModernAward = {
  code: string;
  title: string;
  shortName: string;
  url: string;
  summaryUrl: string;
  classifications: AwardClassification[];
};

function casual(base: number) {
  return Math.round(base * 125) / 100;
}

function level(id: string, name: string, base2026: number, base2025: number): AwardClassification {
  return {
    id,
    name,
    rates: {
      '2026-27': { base: base2026, casual: casual(base2026) },
      '2025-26': { base: base2025, casual: casual(base2025) },
    },
  };
}

export const MODERN_AWARD_CATALOGUE: ModernAward[] = [
  {
    code: 'MA000011',
    title: 'Mining Industry Award 2020',
    shortName: 'Mining Award',
    url: 'https://library.fairwork.gov.au/award/?krn=MA000011',
    summaryUrl: 'https://www.fairwork.gov.au/employment-conditions/awards/awards-summary/ma000011-summary',
    classifications: [
      level('entry', 'Entry Level — Introductory', 26.44, 24.95),
      level('l1', 'Level 1 — Basic', 27.56, 26.31),
      level('l2', 'Level 2 — Intermediate', 28.58, 27.28),
      level('l3', 'Level 3 — Competent', 29.45, 28.12),
      level('l4', 'Level 4 — Advanced', 31.42, 30.00),
      level('l5', 'Level 5 — Advanced specialist', 33.47, 31.95),
      level('l6', 'Level 6 — Dual trade', 35.11, 33.52),
      level('l7', 'Level 7 — Dual trade instrumentation', 36.53, 34.87),
    ],
  },
  {
    code: 'MA000010',
    title: 'Manufacturing and Associated Industries and Occupations Award 2020',
    shortName: 'Manufacturing Award',
    url: 'https://library.fairwork.gov.au/award/?krn=MA000010',
    summaryUrl: 'https://www.fairwork.gov.au/employment-conditions/awards/awards-summary/ma000010-summary',
    classifications: [
      level('c14', 'C14 / V1', 25.74, 24.57),
      level('c13', 'C13 / V2', 26.44, 24.95),
      level('c12', 'C12 / V3', 27.08, 25.85),
      level('c11', 'C11 / V4', 27.97, 26.70),
      level('c10', 'C10 — Engineering/Manufacturing Tradesperson', 29.45, 28.12),
    ],
  },
  {
    code: 'MA000020',
    title: 'Building and Construction General On-site Award 2020',
    shortName: 'Building Award',
    url: 'https://library.fairwork.gov.au/award/?krn=MA000020',
    summaryUrl: 'https://www.fairwork.gov.au/employment-conditions/awards/awards-summary/ma000020-summary',
    classifications: [
      level('cw1a', 'Level 1 (CW/ECW 1) level a', 26.67, 25.46),
      level('cw1b', 'Level 1 (CW/ECW 1) level b', 27.20, 25.97),
      level('cw1c', 'Level 1 (CW/ECW 1) level c', 27.56, 26.31),
      level('cw1d', 'Level 1 (CW/ECW 1) level d', 28.05, 26.78),
      level('cw2', 'Level 2 (CW/ECW 2)', 28.62, 27.32),
      level('cw3', 'Level 3 (CW/ECW 3)', 29.45, 28.12),
      level('cw4', 'Level 4 (CW/ECW 4)', 30.38, 29.00),
      level('cw5', 'Level 5 (CW/ECW 5)', 31.31, 29.89),
      level('cw6', 'Level 6 (CW/ECW 6)', 32.14, 30.68),
      level('cw7', 'Level 7 (CW/ECW 7)', 33.06, 31.56),
      level('cw8', 'Level 8 (CW/ECW 8)', 33.86, 32.32),
      level('cw9', 'Level 9 (ECW 9)', 34.46, 32.90),
    ],
  },
  {
    code: 'MA000038',
    title: 'Road Transport and Distribution Award 2020',
    shortName: 'Road Transport Award',
    url: 'https://library.fairwork.gov.au/award/?krn=MA000038',
    summaryUrl: 'https://www.fairwork.gov.au/employment-conditions/awards/awards-summary/ma000038-summary',
    classifications: [
      level('g1', 'Transport Worker Grade 1', 26.87, 25.65),
      level('g2', 'Transport Worker Grade 2', 27.51, 26.26),
      level('g3', 'Transport Worker Grade 3', 27.83, 26.57),
      level('g4', 'Transport Worker Grade 4', 28.32, 27.04),
      level('g5', 'Transport Worker Grade 5', 28.67, 27.37),
      level('g6', 'Transport Worker Grade 6', 29.00, 27.68),
      level('g7', 'Transport Worker Grade 7', 29.42, 28.09),
      level('g8', 'Transport Worker Grade 8', 30.28, 28.91),
      level('g9', 'Transport Worker Grade 9', 30.78, 29.38),
      level('g10', 'Transport Worker Grade 10', 31.55, 30.12),
    ],
  },
  {
    code: 'MA000025',
    title: 'Electrical, Electronic and Communications Contracting Award 2020',
    shortName: 'Electrical Contracting Award',
    url: 'https://library.fairwork.gov.au/award/?krn=MA000025',
    summaryUrl: 'https://www.fairwork.gov.au/employment-conditions/awards/awards-summary/ma000025-summary',
    classifications: [
      level('g1', 'Electrical worker grade 1', 26.44, 24.95),
      level('g2', 'Electrical worker grade 2', 26.66, 25.45),
      level('g3', 'Electrical worker grade 3', 27.55, 26.30),
      level('g4', 'Electrical worker grade 4', 28.44, 27.15),
      level('g5', 'Electrical worker grade 5', 29.45, 28.12),
      level('g6', 'Electrical worker grade 6', 30.38, 29.00),
      level('g7', 'Electrical worker grade 7', 32.13, 30.67),
      level('g8', 'Electrical worker grade 8', 33.77, 32.24),
      level('g9', 'Electrical worker grade 9', 34.46, 32.90),
      level('g10', 'Electrical worker grade 10', 37.24, 35.55),
    ],
  },
  {
    code: 'MA000002',
    title: 'Clerks — Private Sector Award 2020',
    shortName: 'Clerks Award',
    url: 'https://library.fairwork.gov.au/award/?krn=MA000002',
    summaryUrl: 'https://www.fairwork.gov.au/employment-conditions/awards/awards-summary/ma000002-summary',
    classifications: [
      level('l1y1', 'Level 1 — Year 1', 26.97, 25.75),
      level('l1y2', 'Level 1 — Year 2', 28.24, 26.96),
      level('l1y3', 'Level 1 — Year 3', 29.11, 27.79),
      level('l2y1', 'Level 2 — Year 1', 29.45, 28.12),
      level('l2y2', 'Level 2 — Year 2', 30.00, 28.64),
      level('l3', 'Level 3', 31.11, 29.70),
      level('l4', 'Level 4', 32.67, 31.19),
      level('l5', 'Level 5', 33.99, 32.45),
    ],
  },
];

export type AwardAssessment = {
  code: string;
  title: string;
  shortName: string;
  classificationId: string;
  classification: string;
  url: string;
  baseMinimum: number;
  casualMinimum: number;
  minimum: number;
  payRate: number;
  headroom: number;
  shortfall: number;
  status: 'above' | 'below';
  fy: '2026-27';
  confident: boolean;
  overridden: boolean;
  signedOff: boolean;
};

function roundRate(amount: number) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function awardByCode(code: string | null | undefined) {
  const key = (code ?? '').toUpperCase();
  return MODERN_AWARD_CATALOGUE.find((award) => award.code === key) ?? null;
}

export function searchAwards(query: string) {
  const needle = query.trim().toLowerCase().replace(/[()]/g, ' ');
  if (!needle.trim()) return MODERN_AWARD_CATALOGUE;
  const parts = needle.split(/\s+/).filter(Boolean);
  return MODERN_AWARD_CATALOGUE.filter((award) => {
    const hay = `${award.code} ${award.title} ${award.shortName}`.toLowerCase();
    return parts.every((part) => hay.includes(part));
  });
}

export function awardsForRole(role: string) {
  const matched = matchRole(role);
  const text = role.toLowerCase();
  const relevant = MODERN_AWARD_CATALOGUE.filter((award) => {
    if (award.code === matched.award.code) return true;
    const hay = `${award.title} ${award.shortName}`.toLowerCase();
    return text.split(/\s+/).some((word) => word.length > 3 && hay.includes(word));
  });
  const ordered = [matched.award, ...relevant.filter((award) => award.code !== matched.award.code)];
  return { best: matched, relevant: ordered };
}

export function assessAward(input: {
  role: string;
  payRate: number;
  rateStructure?: 'casual-flat' | 'penalty';
  code?: string | null;
  classificationId?: string | null;
  overridden?: boolean;
  signedOff?: boolean;
}): AwardAssessment {
  const matched = matchRole(input.role);
  const award = (input.code ? awardByCode(input.code) : null) ?? matched.award;
  const classification = award.classifications.find((row) => row.id === input.classificationId) ?? award.classifications.find((row) => row.id === matched.classificationId) ?? award.classifications[0];
  const rates = classification.rates['2026-27'];
  const casualFloor = input.rateStructure !== 'penalty';
  const minimum = casualFloor ? rates.casual : rates.base;
  const payRate = roundRate(Math.max(0, input.payRate));
  const gap = roundRate(payRate - minimum);
  return {
    code: award.code,
    title: award.title,
    shortName: award.shortName,
    classificationId: classification.id,
    classification: classification.name,
    url: award.url,
    baseMinimum: rates.base,
    casualMinimum: rates.casual,
    minimum,
    payRate,
    headroom: gap > 0 ? gap : 0,
    shortfall: gap < 0 ? roundRate(minimum - payRate) : 0,
    status: payRate + 0.001 >= minimum ? 'above' : 'below',
    fy: '2026-27',
    confident: input.code ? true : matched.confident,
    overridden: Boolean(input.overridden || (input.code && awardByCode(input.code))),
    signedOff: Boolean(input.signedOff),
  };
}

function matchRole(role: string): { award: ModernAward; classificationId: string; confident: boolean } {
  const text = role.toLowerCase();
  const pick = (code: string, classificationId: string, confident = true) => ({
    award: awardByCode(code) ?? MODERN_AWARD_CATALOGUE[0],
    classificationId,
    confident,
  });
  if (/electric/.test(text)) return pick('MA000025', 'g5');
  if (/\bmc\b|multi[\s-]?combination|road train|truck|driver/.test(text)) return pick('MA000038', 'g6');
  if (/boilermaker|fitter|welder|turner|machinist|tradesperson/.test(text)) return pick('MA000010', 'c10');
  if (/clerk|admin|accounts|receptionist|payroll officer/.test(text)) return pick('MA000002', 'l2y1');
  if (/carpenter|scaffold|civil|construction|bricklayer|labourer/.test(text)) return pick('MA000020', 'cw3');
  if (/supervisor|superintendent/.test(text)) return pick('MA000011', 'l4');
  if (/mining|operator|dump|excavator|haul|drill|fifo/.test(text)) return pick('MA000011', 'l3');
  return pick('MA000011', 'l3', false);
}
