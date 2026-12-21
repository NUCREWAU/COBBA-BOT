export type Answer = 'yes' | 'no' | 'na';

export type TemplateFormField = {
  id: string;
  label: string;
  kind: string;
  enabled: boolean;
};

export type TemplateForm = {
  fileName: string;
  mode: 'esign' | 'wet-ink';
  fields: TemplateFormField[];
  savedAt: string;
};

export type TemplateItem = {
  id: string;
  title: string;
  hidden?: boolean;
  candidateForm?: boolean;
  form?: TemplateForm | null;
};

export type TemplateSection = { n: number; title: string; items: TemplateItem[] };

export type TemplateSupervisor = {
  name: string;
  position: string;
  mobile: string;
  email: string;
};

export type OnboardTemplate = {
  id: string;
  name: string;
  client?: string;
  site?: string;
  role?: string;
  chaseMissingDocs?: boolean;
  documentNaming?: string;
  supervisor1?: TemplateSupervisor | null;
  supervisor2?: TemplateSupervisor | null;
  sections: TemplateSection[];
};

export const DEFAULT_DOC_NAMING = 'SURNAME, Firstname - Item Title';

export const SECTION_TITLES = [
  'Onboarding forms',
  'MEDICAL',
  'CLIENT SITE FORMS',
  'LICENCES & TICKETS',
  'IDENTITY & CHECKS',
  'MOBILISATION PACK',
  'FINAL STEPS',
] as const;

const INTERNAL_ITEMS = new Set([
  'Medical Booking',
  'Mobilisation Pack Sent',
  'PPE Issued (collected or posted)',
  'Payroll Setup',
  'Client Site Access Approval',
  'Travel / Flights / Accommodation',
  'Site Inductions',
]);

const DEFAULT_ITEMS: string[][] = [
  ['Registration Form', 'Letter of Offer', 'Reference Check 1', 'Reference Check 2', 'ATD', 'WHS Handbook'],
  ['Medical Booking', 'Medical Results', 'Lab DAS', 'Fitness to Drive / Commercial Drivers Medical'],
  ['Client site forms · Site A', 'Client site forms · Site B'],
  ["Driver's Licence (front and back)", 'DOT Check (checked in last 30 days)', 'Tickets and Licences (relevant to the role)', 'WA Fatigue Management Certificate'],
  ['Passport or Birth Certificate', 'PID / Headshot', 'NPC or Stat Dec (within 12 months)', 'VEVO Check (only if no AU/NZ passport or birth certificate)'],
  ['Mobilisation Pack Sent'],
  ['PPE Issued (collected or posted)', 'Employment Contract', 'Payroll Setup', 'Client Site Access Approval', 'Travel / Flights / Accommodation', 'Site Inductions'],
];

export function composeTemplateName(client: string, site: string, role: string) {
  return [client, site, role].map((part) => part.trim()).filter(Boolean).join(' — ').slice(0, 160);
}

export function templateDisplayName(template: OnboardTemplate) {
  const composed = composeTemplateName('', template.site ?? '', template.role ?? '');
  return composed || template.name;
}

function itemDefaults(title: string): Pick<TemplateItem, 'hidden' | 'candidateForm' | 'form'> {
  return { hidden: false, candidateForm: !INTERNAL_ITEMS.has(title), form: null };
}

export function defaultSections(): TemplateSection[] {
  return SECTION_TITLES.map((title, index) => ({
    n: index + 1,
    title,
    items: DEFAULT_ITEMS[index].map((item, itemIndex) => ({
      id: `s${index + 1}i${itemIndex + 1}`,
      title: item,
      ...itemDefaults(item),
    })),
  }));
}

export function defaultTemplates(): OnboardTemplate[] {
  return [
    normaliseTemplate({ id: 'tpl-standard', name: 'Standard mobilisation', client: 'Client A', site: 'Site A', role: 'Site Supervisor', sections: defaultSections() }),
    normaliseTemplate({ id: 'tpl-fifo', name: 'FIFO site start', client: 'Client A', site: 'Site B', role: 'Electrician', sections: defaultSections() }),
  ];
}

export function normaliseTemplate(template: OnboardTemplate): OnboardTemplate {
  const parts = template.name.split('—').map((part) => part.trim()).filter(Boolean);
  const legacy = template.id === 'tpl-standard'
    ? { client: 'Client A', site: 'Site A', role: 'Site Supervisor' }
    : template.id === 'tpl-fifo'
      ? { client: 'Client A', site: 'Site B', role: 'Electrician' }
      : { client: '', site: '', role: '' };
  const client = (template.client || (parts.length === 3 ? parts[0] : legacy.client)).trim();
  const site = (template.site || (parts.length === 3 ? parts[1] : legacy.site)).trim();
  const role = (template.role || (parts.length === 3 ? parts[2] : legacy.role)).trim();
  const sections = (template.sections?.length ? template.sections : defaultSections()).map((section, index) => ({
    n: section.n || index + 1,
    title: section.n === 1 && (!section.title || /onboarding/i.test(section.title))
      ? 'Onboarding forms'
      : section.n === 3 && (section.title === 'CLIENT / SITE' || !section.title) ? 'CLIENT SITE FORMS' : (section.title || SECTION_TITLES[index] || `Section ${index + 1}`),
    items: (section.items ?? []).map((item) => ({
      id: item.id,
      title: item.title,
      hidden: Boolean(item.hidden),
      candidateForm: item.candidateForm ?? !INTERNAL_ITEMS.has(item.title),
      form: item.form ?? null,
    })),
  }));
  const next = {
    ...template,
    client,
    site,
    role,
    chaseMissingDocs: template.chaseMissingDocs !== false,
    documentNaming: (template.documentNaming || DEFAULT_DOC_NAMING).trim() || DEFAULT_DOC_NAMING,
    supervisor1: template.supervisor1 ?? null,
    supervisor2: template.supervisor2 ?? null,
    sections,
  };
  return { ...next, name: templateDisplayName(next) };
}

export function templateItems(template: OnboardTemplate, opts?: { includeHidden?: boolean }) {
  return template.sections.flatMap((section) => section.items).filter((item) => opts?.includeHidden || !item.hidden);
}

export function candidateFormItems(template: OnboardTemplate) {
  return templateItems(template).filter((item) => item.candidateForm !== false);
}

export function sectionLabel(section: TemplateSection) {
  return `${section.n}. ${section.title}`;
}

export function namedDocument(convention: string, person: { first_name: string; last_initial: string }, itemTitle: string) {
  const surname = (person.last_initial || 'Candidate').replace(/\.$/, '').toUpperCase();
  const first = person.first_name || 'Candidate';
  const base = (convention || DEFAULT_DOC_NAMING)
    .replaceAll('SURNAME', surname)
    .replaceAll('Firstname', first)
    .replaceAll('Item Title', itemTitle)
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return `${base || `${surname}, ${first} - ${itemTitle}`}.pdf`;
}
