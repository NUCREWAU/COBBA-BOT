export type Answer = 'yes' | 'no' | 'na';

export type TemplateItem = { id: string; title: string };
export type TemplateSection = { n: number; title: string; items: TemplateItem[] };
export type OnboardTemplate = { id: string; name: string; sections: TemplateSection[] };

export const SECTION_TITLES = [
  'ONBOARDING / DD',
  'MEDICAL',
  'CLIENT / SITE',
  'LICENCES & TICKETS',
  'IDENTITY & CHECKS',
  'MOBILISATION PACK',
  'FINAL STEPS',
] as const;

const DEFAULT_ITEMS: string[][] = [
  ['Registration Form', 'Letter of Offer', 'Reference Check 1', 'Reference Check 2', 'ATD', 'WHS Handbook'],
  ['Medical Booking', 'Medical Results', 'Lab DAS', 'Fitness to Drive / Commercial Drivers Medical'],
  ['Client site forms · Site A', 'Client site forms · Site B'],
  ["Driver's Licence (front and back)", 'DOT Check (checked in last 30 days)', 'Tickets and Licences (relevant to the role)', 'WA Fatigue Management Certificate'],
  ['Passport or Birth Certificate', 'PID / Headshot', 'NPC or Stat Dec (within 12 months)', 'VEVO Check (only if no AU/NZ passport or birth certificate)'],
  ['Mobilisation Pack Sent'],
  ['PPE Issued (collected or posted)', 'Employment Contract', 'Payroll Setup', 'Client Site Access Approval', 'Travel / Flights / Accommodation', 'Site Inductions'],
];

export function defaultSections(): TemplateSection[] {
  return SECTION_TITLES.map((title, index) => ({
    n: index + 1,
    title,
    items: DEFAULT_ITEMS[index].map((item, itemIndex) => ({ id: `s${index + 1}i${itemIndex + 1}`, title: item })),
  }));
}

export function defaultTemplates(): OnboardTemplate[] {
  return [
    { id: 'tpl-standard', name: 'Standard mobilisation', sections: defaultSections() },
    { id: 'tpl-fifo', name: 'FIFO site start', sections: defaultSections() },
  ];
}

export function templateItems(template: OnboardTemplate) {
  return template.sections.flatMap((section) => section.items);
}

export function sectionLabel(section: TemplateSection) {
  return `${section.n}. ${section.title}`;
}
