import 'server-only';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { cookies } from 'next/headers';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCustomer, getOnboardPeople, type OnboardPerson } from './data';
import { DEMO_CUSTOMER } from './demo';
import { hireDemoEnabled } from './demo-flag';
import { defaultMedicalConnections, type MedicalConnections } from './medical-providers';
import { calculateCharge, type ChargeQuote, type RateCard } from '@/lib/pay/oncosts';
import type { AwardAssessment } from '@/lib/pay/modern-awards';
import { defaultTemplates, normaliseTemplate, templateItems, type Answer, type OnboardTemplate } from './onboard-catalog';
import { getMemberOrNull } from './session';

export const PORTAL_STATE_COOKIE = 'cobba_portal_state';
export const PORTAL_SID_COOKIE = 'cobba_portal_sid';

export type MedicalBooking = {
  status: 'requested' | 'confirmed';
  providerId: string;
  providerName: string;
  preferredDate: string | null;
  locationNotes: string | null;
  testType: string | null;
  appointmentAt: string | null;
  clinicLocation: string | null;
  bookingReference: string | null;
  requestedAt: string;
  confirmedAt: string | null;
};

export type WorkerRecord = {
  deployed: boolean;
  templateId: string | null;
  answers: Record<string, Answer>;
  notes: Record<string, string>;
  employment: 'pay' | 'direct' | null;
  mobeSentAt: string | null;
  mobeTo: string | null;
  mobeCc: string | null;
  consultant: string;
  client: string;
  medicalBooking: MedicalBooking | null;
  legalName?: string | null;
  cvFileName?: string | null;
};

export type PayApprover = { name: string; email: string; mobile: string; position?: string };

export type PaySetup = {
  approver1: PayApprover | null;
  approver2: PayApprover | null;
  billingEmail: string;
  confirmedAt: string | null;
};

export type PayOffer = {
  id: string;
  workerId: string | null;
  name: string;
  role: string;
  site: string;
  startDate: string;
  rate: string;
  roster: string;
  status: 'awaiting' | 'approved';
  email?: string | null;
  mobile?: string | null;
  timesheetApprover?: { name: string; email: string; mobile: string; position?: string };
  accounts?: { name: string; email: string; notes: string; phone?: string };
  quote?: PayQuoteDetails;
};

export type PayQuoteDetails = {
  state: string;
  awardId: string;
  awardClassificationId?: string;
  awardLabel: string;
  awardCheck?: AwardAssessment;
  rateStructure: 'casual-flat' | 'penalty';
  hourlyRate: number;
  hourly?: {
    base: number;
    superannuation: number;
    payrollTax: number;
    workersComp: number;
    markup: number;
    exGst: number;
    gst: number;
    incGst: number;
    payrollTaxRate: number;
    workersCompRate: number;
  };
  hours: { ordinary: number; overtime: number; saturday: number; sunday: number; publicHoliday: number };
  wages: number;
  superannuation: number;
  payrollTax: number;
  workersComp: number;
  weeklyTotal: number;
  charge?: ChargeQuote;
  rateSnapshot?: RateCard;
  supervisor1: { name: string; position: string; mobile: string; email: string };
  supervisor2: { name: string; position: string; mobile: string; email: string };
  accountsName: string;
  accountsEmail: string;
  accountsPhone: string;
  poRequired: boolean;
  poFrequency: string;
  poNumber: string;
  termsAcceptedAt: string;
};

export type PayChecklistKey = 'placement' | 'letter' | 'contract' | 'whs' | 'atd' | 'astute';

export type PayWorker = {
  id: string;
  name: string;
  role: string;
  site: string;
  startDate: string | null;
  email?: string | null;
  mobile?: string | null;
  rate?: string;
  roster?: string;
  awardLabel?: string;
  checklist: Record<PayChecklistKey, boolean>;
  payrollReady: boolean;
  super12Active: boolean;
  placementConfirmed?: boolean;
  astuteReady?: boolean;
};

export type PortalState = {
  templates: OnboardTemplate[];
  workers: Record<string, WorkerRecord>;
  offers: PayOffer[];
  payWorkers: PayWorker[];
  medicalProviders: MedicalConnections;
  paySetup: PaySetup;
  demoVacancies?: import('./data').Vacancy[];
};

export type Starter = OnboardPerson & WorkerRecord & {
  templateName: string | null;
  red: number;
  compliant: number;
  ready: boolean;
};

const RILEY = '00000000-0000-0000-0000-0000000000ea';
const TAYLOR = '00000000-0000-0000-0000-0000000000eb';
const PRIYA = '00000000-0000-0000-0000-0000000000ec';
const NATHAN = '00000000-0000-0000-0000-0000000000ed';
const JORDAN = '00000000-0000-0000-0000-0000000000ee';

function blankWorker(partial: Partial<WorkerRecord> = {}): WorkerRecord {
  return {
    deployed: false,
    templateId: null,
    answers: {},
    notes: {},
    employment: null,
    mobeSentAt: null,
    mobeTo: null,
    mobeCc: null,
    consultant: 'Sam Lee',
    client: 'Client A',
    medicalBooking: null,
    ...partial,
  };
}

function fillAnswers(template: OnboardTemplate, yesCount: number, notes: Record<string, string> = {}) {
  const answers: Record<string, Answer> = {};
  templateItems(template).forEach((item, index) => {
    answers[item.id] = index < yesCount ? 'yes' : 'no';
  });
  return { answers, notes };
}

function demoState(): PortalState {
  const templates = defaultTemplates();
  const standard = templates[0];
  const taylor = fillAnswers(standard, 16, {
    s2i1: 'Confirmed 20/12/2026',
    s4i1: 'Expires 11/2028',
    s5i3: 'Issued 02/12/2026',
  });
  taylor.answers.s5i3 = 'yes';
  const priya = fillAnswers(standard, 9, { s1i1: 'Returned 19/12/2026', s2i1: 'Booking requested' });
  priya.answers.s2i1 = 'no';
  const nathan = fillAnswers(standard, templateItems(standard).length, {
    s4i1: 'Expires 03/2029',
    s4i2: 'Checked 18/12/2026',
    s5i3: 'Issued 08/12/2026',
    s6i1: 'Sent 21/12/2026',
  });
  Object.keys(nathan.answers).forEach((id) => { nathan.answers[id] = 'yes'; });
  return {
    templates,
    workers: {
      [RILEY]: blankWorker({ deployed: false, consultant: 'Sam Lee' }),
      [TAYLOR]: blankWorker({
        deployed: true,
        templateId: standard.id,
        ...taylor,
        medicalBooking: {
          status: 'confirmed',
          providerId: 'sonic-healthplus',
          providerName: 'Clinic',
          preferredDate: '06/01/2027',
          locationNotes: 'Perth clinic',
          testType: 'Pre-employment medical',
          appointmentAt: '2027-01-06T01:30:00.000Z',
          clinicLocation: 'Perth clinic',
          bookingReference: 'MED-18422',
          requestedAt: '2026-12-20T02:00:00.000Z',
          confirmedAt: '2026-12-20T04:10:00.000Z',
        },
      }),
      [PRIYA]: blankWorker({
        deployed: true,
        templateId: standard.id,
        ...priya,
        consultant: 'Alex Chen',
        medicalBooking: {
          status: 'requested',
          providerId: 'knight-health',
          providerName: 'Clinic',
          preferredDate: '08/01/2027',
          locationNotes: 'Perth',
          testType: 'Medical and Lab DAS',
          appointmentAt: null,
          clinicLocation: null,
          bookingReference: null,
          requestedAt: '2026-12-21T03:10:00.000Z',
          confirmedAt: null,
        },
      }),
      [NATHAN]: blankWorker({
        deployed: true,
        templateId: standard.id,
        ...nathan,
        mobeSentAt: '2026-12-21T05:55:00.000Z',
        mobeTo: DEMO_CUSTOMER.billing_email,
        mobeCc: 'hello@cobbabot.com.au',
      }),
      [JORDAN]: blankWorker({
        deployed: true,
        templateId: standard.id,
        ...nathan,
      }),
    },
    offers: [
      {
        id: 'offer-jordan',
        workerId: JORDAN,
        name: 'Jordan M.',
        role: 'Site Supervisor',
        site: 'Site A',
        startDate: '2027-01-18',
        rate: '$128.50/hr + GST',
        roster: '2:1 FIFO',
        email: 'jordan.m@example.com',
        mobile: '0400 888 111',
        status: 'awaiting',
        quote: {
          state: 'WA',
          awardId: 'mining-2020',
          awardLabel: 'Mining Industry Award 2020 (General Mining)',
          rateStructure: 'casual-flat',
          hourlyRate: 85,
          hours: { ordinary: 0, overtime: 0, saturday: 0, sunday: 0, publicHoliday: 0 },
          wages: 0,
          superannuation: 0,
          payrollTax: 0,
          workersComp: 0,
          weeklyTotal: 0,
          charge: calculateCharge({ base: 85, state: 'WA' }),
          rateSnapshot: calculateCharge({ base: 85, state: 'WA' }).snapshot,
          supervisor1: { name: 'Sam Lee', position: 'Hiring Manager', mobile: '0400 111 222', email: 'sam.lee@example.com' },
          supervisor2: { name: 'Alex Chen', position: 'Mobilisation Contact', mobile: '0400 333 444', email: 'alex.chen@example.com' },
          accountsName: 'Client A Accounts',
          accountsEmail: 'accounts@client-a.example',
          accountsPhone: '08 9321 5500',
          poRequired: false,
          poFrequency: '',
          poNumber: '',
          termsAcceptedAt: '2026-12-20T02:00:00.000Z',
        },
      },
    ],
    payWorkers: [
      {
        id: 'pay-casey',
        name: 'Casey L.',
        role: 'Boilermaker',
        site: 'Site A',
        startDate: '2027-01-08',
        email: 'casey.l@example.com',
        mobile: '0400 222 111',
        rate: '$58.00/hr',
        roster: '2:1 FIFO',
        checklist: { placement: true, letter: true, contract: true, whs: false, atd: false, astute: false },
        payrollReady: false,
        super12Active: false,
        placementConfirmed: false,
        astuteReady: false,
      },
      {
        id: 'pay-morgan',
        name: 'Morgan P.',
        role: 'Site Supervisor',
        site: 'Site A',
        startDate: '2027-01-05',
        email: 'morgan.p@example.com',
        mobile: '0400 222 222',
        rate: '$72.00/hr',
        roster: '8:6 FIFO',
        checklist: { placement: true, letter: true, contract: true, whs: true, atd: true, astute: true },
        payrollReady: true,
        super12Active: true,
        placementConfirmed: true,
        astuteReady: true,
      },
    ],
    medicalProviders: defaultMedicalConnections(true),
    paySetup: { approver1: null, approver2: null, billingEmail: '', confirmedAt: null },
  };
}

function emptyState(): PortalState {
  return { templates: defaultTemplates(), workers: {}, offers: [], payWorkers: [], medicalProviders: defaultMedicalConnections(false), paySetup: { approver1: null, approver2: null, billingEmail: '', confirmedAt: null }, demoVacancies: [] };
}

export function paySetupComplete(setup: PaySetup | null | undefined) {
  return Boolean(setup?.confirmedAt && setup.approver1?.name && setup.approver1.email && setup.approver1.mobile && setup.approver2?.name && setup.approver2.email && setup.approver2.mobile && setup.billingEmail);
}

function safeId(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) || 'anon';
}

function diskStatePath(customerId: string, sid: string) {
  return `/tmp/cobba-portal-state/${safeId(customerId)}/${safeId(sid)}.json`;
}

function storageStatePath(customerId: string, sid: string) {
  return `portal-state/${safeId(customerId)}/${safeId(sid)}.json`;
}

function clinicBooking(booking: MedicalBooking | null | undefined, fallback: MedicalBooking | null) {
  const source = booking ?? fallback;
  if (!source) return null;
  return { ...source, providerName: 'Clinic' };
}

function refreshDemoSaved(saved: Partial<PortalState>, base: PortalState): Partial<PortalState> {
  const workers = { ...base.workers };
  for (const [id, worker] of Object.entries(saved.workers ?? {})) {
    const seed = base.workers[id];
    if (!seed) {
      workers[id] = { ...worker, medicalBooking: clinicBooking(worker.medicalBooking, null) };
      continue;
    }
    const answers = { ...seed.answers, ...(worker.answers ?? {}) };
    const notes = { ...seed.notes, ...(worker.notes ?? {}) };
    if (id === TAYLOR) {
      answers.s5i3 = 'yes';
      notes.s5i3 = 'Issued 02/12/2026';
    }
    workers[id] = {
      ...seed,
      ...worker,
      answers,
      notes,
      medicalBooking: clinicBooking(worker.medicalBooking, seed.medicalBooking),
    };
  }
  const offers = (saved.offers ?? base.offers).map((offer) => {
    const seed = base.offers.find((row) => row.id === offer.id || (row.name === 'Jordan M.' && offer.name === 'Jordan M.'));
    const staleJordan = offer.name === 'Jordan M.' && (offer.role !== 'Site Supervisor' || /AUD|\$62/.test(offer.rate) || !offer.quote?.charge);
    if (seed && staleJordan) return { ...seed, status: offer.status === 'approved' ? 'approved' : seed.status };
    return { ...offer, rate: offer.rate.replace(/^AUD\s*/, '$') };
  });
  return {
    ...saved,
    workers,
    offers,
    medicalProviders: { ...base.medicalProviders },
  };
}

function hydrateState(saved: Partial<PortalState> | null, base: PortalState): PortalState {
  if (!saved) return { ...base, templates: base.templates.map(normaliseTemplate), payWorkers: base.payWorkers.map(normalisePayWorker), paySetup: base.paySetup };
  const source = hireDemoEnabled() ? refreshDemoSaved(saved, base) : saved;
  return {
    templates: (source.templates?.length ? source.templates : base.templates).map(normaliseTemplate),
    workers: { ...base.workers, ...(source.workers ?? {}) },
    offers: (source.offers ?? base.offers).map((offer) => {
      const demo = base.offers.find((row) => row.id === offer.id);
      return { ...offer, email: offer.email || demo?.email || null, mobile: offer.mobile || demo?.mobile || null, rate: offer.rate.replace(/^AUD\s*/, '$') };
    }),
    payWorkers: (source.payWorkers ?? base.payWorkers).map((worker) => {
      const normalised = normalisePayWorker(worker);
      return { ...normalised, rate: (normalised.rate || '').replace(/^AUD\s*/, '$') };
    }),
    medicalProviders: hireDemoEnabled() ? { ...base.medicalProviders } : { ...base.medicalProviders, ...(source.medicalProviders ?? {}) },
    paySetup: { ...base.paySetup, ...(source.paySetup ?? {}) },
    demoVacancies: source.demoVacancies ?? base.demoVacancies ?? [],
  };
}

async function readSavedState(customerId: string, sid: string): Promise<Partial<PortalState> | null> {
  try {
    return JSON.parse(await readFile(diskStatePath(customerId, sid), 'utf8')) as Partial<PortalState>;
  } catch {
    // Fall through to shared storage when this instance has no local copy.
  }
  if (hireDemoEnabled()) return null;
  const admin = createAdminClient();
  if (!admin) return null;
  const stored = await admin.storage.from('documents').download(storageStatePath(customerId, sid));
  if (stored.error || !stored.data) return null;
  const text = await stored.data.text();
  try {
    const saved = JSON.parse(text) as Partial<PortalState>;
    await mkdir(`/tmp/cobba-portal-state/${safeId(customerId)}`, { recursive: true });
    await writeFile(diskStatePath(customerId, sid), text);
    return saved;
  } catch {
    return null;
  }
}

export async function readPortalState(): Promise<PortalState> {
  const base = hireDemoEnabled() ? demoState() : emptyState();
  const me = await getMemberOrNull();
  const customerId = me?.customerId ?? 'anon';
  const jar = await cookies();
  const sid = jar.get(PORTAL_SID_COOKIE)?.value;
  if (sid) {
    const saved = await readSavedState(customerId, sid);
    if (saved) return hydrateState(saved, base);
  }
  const raw = jar.get(PORTAL_STATE_COOKIE)?.value;
  if (!raw) return hydrateState(null, base);
  try {
    return hydrateState(JSON.parse(raw) as Partial<PortalState>, base);
  } catch {
    return hydrateState(null, base);
  }
}

export async function writePortalState(state: PortalState) {
  const me = await getMemberOrNull();
  const customerId = me?.customerId ?? 'anon';
  const jar = await cookies();
  let sid = jar.get(PORTAL_SID_COOKIE)?.value ?? '';
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(sid)) {
    sid = crypto.randomUUID();
    jar.set(PORTAL_SID_COOKIE, sid, { path: '/', sameSite: 'lax', httpOnly: true, maxAge: 60 * 60 * 24 * 30 });
  }
  const payload = JSON.stringify(state);
  await mkdir(`/tmp/cobba-portal-state/${safeId(customerId)}`, { recursive: true });
  await writeFile(diskStatePath(customerId, sid), payload);
  if (!hireDemoEnabled()) {
    const admin = createAdminClient();
    if (admin) {
      await admin.storage.from('documents').upload(storageStatePath(customerId, sid), payload, { contentType: 'application/json', upsert: true });
    }
  }
  if (jar.get(PORTAL_STATE_COOKIE)) {
    jar.set(PORTAL_STATE_COOKIE, '', { path: '/', sameSite: 'lax', httpOnly: true, maxAge: 0 });
  }
}

export function scoreWorker(person: OnboardPerson, record: WorkerRecord, templates: OnboardTemplate[]): Starter {
  const template = templates.find((row) => row.id === record.templateId) ?? templates[0];
  const items = template ? templateItems(template) : [];
  const clear = items.filter((item) => record.answers[item.id] === 'yes' || record.answers[item.id] === 'na').length;
  const red = items.length - clear;
  const compliant = items.length ? Math.round((clear / items.length) * 100) : 0;
  return {
    ...person,
    ...record,
    templateName: record.templateId ? (templates.find((row) => row.id === record.templateId)?.name ?? null) : null,
    red,
    compliant,
    ready: record.deployed && items.length > 0 && red === 0,
  };
}

export async function loadOnboard(customerId: string) {
  const { readStoredBookings } = await import('./medical-booking-store');
  const { applyBookingRecord } = await import('./medical-booking');
  const [people, state, customer, stored] = await Promise.all([getOnboardPeople(customerId), readPortalState(), getCustomer(customerId), readStoredBookings()]);
  const client = customer?.name ?? 'Client';
  const consultant = customer?.hiring_manager_name || 'Consultant';
  const starters = people.map((person) => {
    const record = state.workers[person.id] ?? blankWorker({
      deployed: person.source === 'standalone',
      client,
      consultant,
    });
    const booking = stored[person.id] ?? record.medicalBooking;
    if (booking) applyBookingRecord(record, booking, state.templates);
    return scoreWorker(person, { ...record, client: record.client || client, consultant: record.consultant || consultant }, state.templates);
  });
  return {
    state,
    customer,
    queue: starters.filter((person) => !person.deployed),
    mobilising: starters.filter((person) => person.deployed).sort((a, b) => String(a.start_date ?? '9999').localeCompare(String(b.start_date ?? '9999'))),
    templates: state.templates,
  };
}

export function startCountdown(start: string | null, tz = 'Australia/Perth') {
  if (!start) return 'Start date to be confirmed';
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const days = Math.round((Date.parse(`${start}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  if (days === 0) return 'Starts today';
  if (days === 1) return 'Starts tomorrow';
  if (days < 0) return `Started ${Math.abs(days)} days ago`;
  return `Starts in ${days} days`;
}

export const PAY_STEPS: { key: PayChecklistKey; label: string }[] = [
  { key: 'placement', label: 'Placement recorded' },
  { key: 'letter', label: 'Letter of offer' },
  { key: 'contract', label: 'Employment contract' },
  { key: 'whs', label: 'WHS induction' },
  { key: 'atd', label: 'Authority to deduct form' },
  { key: 'astute', label: 'Payroll link' },
];

export const ASTUTE_PAYROLL_FALLBACK = 'https://nucrew.astutepayroll.com/nucrew/auth/login/';

/** NUCREW Astute Payroll portal. NEXT_PUBLIC_ASTUTE_PAYROLL_URL overrides the default when set. */
export function astutePayrollUrl() {
  const configured = process.env.NEXT_PUBLIC_ASTUTE_PAYROLL_URL?.trim();
  return configured || ASTUTE_PAYROLL_FALLBACK;
}

const DEMO_PAY_CONTACTS: Record<string, { email: string; mobile: string; rate: string; roster: string }> = {
  'pay-casey': { email: 'casey.l@example.com', mobile: '0400 222 111', rate: '$58.00/hr', roster: '2:1 FIFO' },
  'pay-morgan': { email: 'morgan.p@example.com', mobile: '0400 222 222', rate: '$72.00/hr', roster: '8:6 FIFO' },
};

export function normalisePayWorker(worker: PayWorker): PayWorker {
  const payrollReady = Boolean(worker.payrollReady);
  const super12Active = Boolean(worker.super12Active);
  const demo = hireDemoEnabled() ? DEMO_PAY_CONTACTS[worker.id] : undefined;
  return {
    ...worker,
    email: worker.email || demo?.email || null,
    mobile: worker.mobile || demo?.mobile || null,
    rate: worker.rate || demo?.rate || '',
    roster: worker.roster || demo?.roster || '',
    payrollReady,
    super12Active,
    placementConfirmed: Boolean(worker.placementConfirmed),
    astuteReady: Boolean(worker.astuteReady),
    checklist: {
      placement: Boolean(worker.checklist.placement ?? (worker.checklist as { jobadder?: boolean }).jobadder),
      letter: Boolean(worker.checklist.letter),
      contract: Boolean(worker.checklist.contract),
      whs: Boolean(worker.checklist.whs),
      atd: Boolean(worker.checklist.atd),
      astute: payrollReady && super12Active,
    },
  };
}

export function payWorkerReady(worker: PayWorker) {
  return Boolean(worker.payrollReady);
}
