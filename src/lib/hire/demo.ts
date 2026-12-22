import type { Funnel, InterviewRow, ShortlistRow, StageCandidate, Vacancy } from "./data";
import type { Member } from "./session";

export const DEMO_CUSTOMER_ID = "00000000-0000-0000-0000-0000000000a1";

export const DEMO_MEMBER: Member = {
  userId: "00000000-0000-0000-0000-0000000000d1",
  customerId: DEMO_CUSTOMER_ID,
  customerName: "Client A",
  timezone: "Australia/Perth",
  fullName: "Sam Lee",
  email: "sam.lee@example.com",
  mobile: null,
  role: "admin",
};

export const DEMO_CUSTOMER = {
  id: DEMO_CUSTOMER_ID,
  name: "Client A",
  abn: "12 345 678 901",
  business_address: "Level 4, 100 St Georges Terrace, Perth WA 6000",
  billing_email: "accounts@client-a.example",
  hiring_manager_name: "Sam Lee",
  hiring_manager_email: "sam.lee@example.com",
  hiring_manager_mobile: "0400 111 222",
  mobilisation_contact_name: "Alex Chen",
  mobilisation_contact_email: "alex.chen@example.com",
  mobilisation_contact_mobile: "0400 333 444",
  billing_on_file: "Visa ending 4242",
  terms_signed_on: "2026-12-14",
  brand_logo_url: "",
  brand_colour: "",
  ms_tenant_id: "demo-outlook",
  setup_credit_application_done: true,
  setup_credit_check_ref: "DEMO-CREDIT-OK",
  stripe_customer_id: "cus_demo_client_a",
  stripe_subscription_id: "sub_demo_client_a",
  plan_tier: "silver",
  subscription_status: "active",
  active_since: "2026-12-14T00:00:00+08:00",
  current_period_end: "2027-01-14T00:00:00+08:00",
  cancel_at_period_end: false,
  canceled_at: null,
  approval_status: "approved" as const,
  setup_submitted_at: "2026-12-14T01:00:00+08:00",
  account_approved_at: "2026-12-14T02:00:00+08:00",
  account_approved_by: "hello@cobbabot.com.au",
  timezone: "Australia/Perth",
};

export const DEMO_RECEIPTS = [
  {
    id: "00000000-0000-0000-0000-0000000000r1",
    receipt_number: "CB-DEMO-1001",
    description: "COBBA BOT — Silver subscription, billed every 4 weeks",
    subtotal_cents: 300000,
    gst_cents: 30000,
    total_cents: 330000,
    currency: "AUD",
    paid_at: "2026-12-14T01:00:00+08:00",
    emailed_to: "accounts@client-a.example",
    emailed_at: "2026-12-14T01:00:05+08:00",
    stripe_hosted_invoice_url: null,
    stripe_invoice_pdf: null,
  },
];

export const DEMO_SITES = [
  { id: "00000000-0000-0000-0000-0000000000b1", name: "Site A", address: "Kalgoorlie WA" },
  { id: "00000000-0000-0000-0000-0000000000b2", name: "Site B", address: "Perth WA" },
  { id: "00000000-0000-0000-0000-0000000000b3", name: "Head office (saved)", address: "Perth Metro" },
];

const V_SUP = "00000000-0000-0000-0000-0000000000c1";
const V_ELE = "00000000-0000-0000-0000-0000000000c2";
const V_ACC = "00000000-0000-0000-0000-0000000000c3";
const V_FIT = "00000000-0000-0000-0000-0000000000c4";

export const DEMO_VACANCIES: Vacancy[] = [
  { id: V_SUP, title: "Site Supervisor", positions: 2, status: "interview", created_at: "2026-12-18T02:00:00+08:00", pay_text: "Casual · Penalty Rates · $85 / hr", roster: "2:1 FIFO", jobadder_job_id: null, work_type: "casual", workplace_text: "Site A — Kalgoorlie WA", salary_type: "PerHour", sites: { name: "Site A", address: "Kalgoorlie WA" } },
  { id: V_ELE, title: "Electrician", positions: 1, status: "shortlist", created_at: "2026-12-19T02:00:00+08:00", pay_text: "Casual · Casual Flat Rate · $55 / hr", roster: "Mon to Fri", jobadder_job_id: null, work_type: "casual", workplace_text: "Site B — Perth WA", salary_type: "PerHour", sites: { name: "Site B", address: "Perth WA" } },
  { id: V_ACC, title: "Accounts Officer", positions: 1, status: "team_check", created_at: "2026-12-21T02:00:00+08:00", pay_text: "Permanent · Annual salary · $75,000 to $85,000 / year + Super", roster: "Standard", jobadder_job_id: null, work_type: "permanent", workplace_text: "Head office (saved) — Perth Metro", salary_type: "PerYear", sites: { name: "Head office", address: "Perth Metro" } },
  { id: V_FIT, title: "Fitter", positions: 3, status: "hired", created_at: "2026-12-20T02:00:00+08:00", pay_text: "Casual · Casual Flat Rate · $60 / hr", roster: "4:3 roster", jobadder_job_id: null, work_type: "casual", workplace_text: "Site A — Kalgoorlie WA", salary_type: "PerHour", sites: { name: "Site A", address: "Kalgoorlie WA" } },
];

export const DEMO_FUNNELS: Record<string, Funnel> = {
  [V_SUP]: { found: 558, screened: 325, contacted: 66, interested: 14, shortlisted: 6 },
  [V_ELE]: { found: 212, screened: 138, contacted: 31, interested: 8, shortlisted: 2 },
  [V_ACC]: { found: 0, screened: 0, contacted: 0, interested: 0, shortlisted: 0 },
  [V_FIT]: { found: 86, screened: 40, contacted: 18, interested: 6, shortlisted: 3 },
};

export const DEMO_VACANCY_DETAIL: Record<string, string> = {
  [V_FIT]: "1 of 3 hired · Taylor R. now in Onboard",
};

const FORM = [
  { label: "Date of birth", value: "14/03/1984" },
  { label: "Height / weight", value: "182 cm / 88 kg" },
  { label: "Work rights", value: "Australian citizen" },
  { label: "Criminal history", value: "None declared" },
  { label: "Medical", value: "None declared" },
  { label: "Licence", value: "HR · exp 2029" },
];

export const DEMO_SHORTLIST: ShortlistRow[] = [
  {
    id: "00000000-0000-0000-0000-0000000000e1",
    stage: "shortlisted",
    stars: 5,
    headline: "Site Supervisor · 9 yrs · Perth WA",
    why: ["5+ yrs supervising", "Statutory ticket", "2:1 roster", "WA based", "Right to work", "Available in 2 weeks"],
    flag: null,
    candidate: { id: "00000000-0000-0000-0000-0000000000f1", first_name: "Jordan", last_initial: "M", mobile: null, email: null },
    vacancy: { id: V_SUP, title: "Site Supervisor", customer_id: DEMO_CUSTOMER_ID },
    form: FORM,
    refs: [
      { id: "r1", referee_label: "Shift Manager, Company B", status: "done", summary: "strongly recommends" },
      { id: "r2", referee_label: "Superintendent, Company C", status: "done", summary: "would rehire" },
    ],
  },
  {
    id: "00000000-0000-0000-0000-0000000000e2",
    stage: "shortlisted",
    stars: 5,
    headline: "Site Supervisor · 7 yrs · Kalgoorlie WA",
    why: ["5+ yrs supervising", "White card", "2:1 roster", "WA based", "Right to work", "Available now"],
    flag: null,
    candidate: { id: "00000000-0000-0000-0000-0000000000f2", first_name: "Sam", last_initial: "K", mobile: null, email: null },
    vacancy: { id: V_SUP, title: "Site Supervisor", customer_id: DEMO_CUSTOMER_ID },
    form: FORM,
    refs: [
      { id: "r3", referee_label: "Project Manager, Company D", status: "done", summary: "recommends" },
      { id: "r4", referee_label: "Supervisor, Company E", status: "done", summary: "would rehire" },
    ],
  },
  {
    id: "00000000-0000-0000-0000-0000000000e3",
    stage: "shortlisted",
    stars: 4,
    headline: "Fitter · 6 yrs · Perth WA",
    why: ["Trade certificate", "8:6 roster", "WA based", "Right to work"],
    flag: null,
    candidate: { id: "00000000-0000-0000-0000-0000000000f3", first_name: "Alex", last_initial: "T", mobile: null, email: null },
    vacancy: { id: V_FIT, title: "Fitter", customer_id: DEMO_CUSTOMER_ID },
    form: FORM,
    refs: [
      { id: "r5", referee_label: "Leading Hand, Company F", status: "done", summary: null },
      { id: "r6", referee_label: "Supervisor, Company G", status: "sent", summary: null },
    ],
  },
  {
    id: "00000000-0000-0000-0000-0000000000e4",
    stage: "shortlisted",
    stars: 3,
    headline: "Site Supervisor · 5 yrs · Bunbury WA",
    why: ["5+ yrs supervising", "2:1 roster", "Right to work"],
    flag: "One answer needs a person to look at it.",
    candidate: { id: "00000000-0000-0000-0000-0000000000f4", first_name: "Morgan", last_initial: "P", mobile: null, email: null },
    vacancy: { id: V_SUP, title: "Site Supervisor", customer_id: DEMO_CUSTOMER_ID },
    form: [
      { label: "Date of birth", value: "11/11/1979" },
      { label: "Height / weight", value: "170 cm / 95 kg" },
      { label: "Work rights", value: "Australian citizen" },
      { label: "Criminal history", value: "Declared, details given" },
      { label: "Medical", value: "None declared" },
      { label: "Licence", value: "C · exp 2026" },
    ],
    refs: [
      { id: "r7", referee_label: "Referee 1 · Supervisor, Company H", status: "done", summary: null },
      { id: "r8", referee_label: "Referee 2", status: "not_given", summary: null },
    ],
  },
];

export const DEMO_INTERVIEWS: InterviewRow[] = [
  {
    id: "00000000-0000-0000-0000-0000000000a8",
    starts_at: "2026-12-28T10:00:00+08:00",
    ends_at: "2026-12-28T10:30:00+08:00",
    mode: "phone",
    status: "confirmed",
    decision: null,
    vacancy_candidate_id: "00000000-0000-0000-0000-0000000000e8",
    candidate: { first_name: "Casey", last_initial: "D" },
    role: "Fitter",
  },
  {
    id: "00000000-0000-0000-0000-0000000000a9",
    starts_at: "2026-12-30T09:00:00+08:00",
    ends_at: "2026-12-30T09:30:00+08:00",
    mode: "teams",
    status: "confirmed",
    decision: null,
    vacancy_candidate_id: "00000000-0000-0000-0000-0000000000e2",
    candidate: { first_name: "Sam", last_initial: "K" },
    role: "Site Supervisor",
  },
  {
    id: "00000000-0000-0000-0000-0000000000aa",
    starts_at: "2026-12-21T09:30:00+08:00",
    ends_at: "2026-12-21T10:00:00+08:00",
    mode: "teams",
    status: "confirmed",
    decision: null,
    vacancy_candidate_id: "00000000-0000-0000-0000-0000000000e9",
    candidate: { first_name: "Riley", last_initial: "B" },
    role: "Site Supervisor",
  },
];

export const DEMO_HIRED = [
  {
    id: "00000000-0000-0000-0000-0000000000ea",
    hired_at: "2026-12-24T02:00:00+08:00",
    start_date: "2027-01-11",
    items_done: 10,
    items_total: 27,
    candidate: { first_name: "Riley", last_initial: "B", mobile: "0400 111 222", email: "riley.b@example.com" },
    role: "Site Supervisor",
    site: "Site A",
    source: "hire" as const,
  },
  {
    id: "00000000-0000-0000-0000-0000000000ec",
    hired_at: "2026-12-21T03:10:00+08:00",
    start_date: "2027-01-18",
    items_done: 6,
    items_total: 27,
    candidate: { first_name: "Priya", last_initial: "S", mobile: "0400 555 101", email: "priya.s@example.com" },
    role: "Electrician",
    site: "Site B",
    source: "standalone" as const,
  },
  {
    id: "00000000-0000-0000-0000-0000000000eb",
    hired_at: "2026-12-20T02:00:00+08:00",
    start_date: "2027-01-05",
    items_done: 19,
    items_total: 27,
    candidate: { first_name: "Taylor", last_initial: "R", mobile: "0400 333 444", email: "taylor.r@example.com" },
    role: "Fitter",
    site: "Site A",
    source: "hire" as const,
  },
  {
    id: "00000000-0000-0000-0000-0000000000ed",
    hired_at: "2026-12-18T02:00:00+08:00",
    start_date: "2027-01-12",
    items_done: 27,
    items_total: 27,
    candidate: { first_name: "Nathan", last_initial: "B", mobile: "0400 777 888", email: "nathan.b@example.com" },
    role: "Boilermaker",
    site: "Site A",
    source: "standalone" as const,
  },
  {
    id: "00000000-0000-0000-0000-0000000000ee",
    hired_at: "2026-12-22T02:00:00+08:00",
    start_date: "2027-01-18",
    items_done: 27,
    items_total: 27,
    candidate: { first_name: "Jordan", last_initial: "M", mobile: "0400 888 111", email: "jordan.m@example.com" },
    role: "Site Supervisor",
    site: "Site A",
    source: "hire" as const,
  },
];

export const DEMO_ONBOARD_TODAY = {
  reminders: 8,
  medicals: 2,
  signatures: 5,
  packs: 1,
};

export const DEMO_ONBOARD_FEED = [
  { id: "f6", at: "2026-12-21T15:12:00+08:00", person: "00000000-0000-0000-0000-0000000000ea", text: "Sent Riley B. a reminder for the police check by SMS and email" },
  { id: "f5", at: "2026-12-21T14:48:00+08:00", person: "00000000-0000-0000-0000-0000000000eb", text: "Booked Taylor R. for a pre-employment medical in Perth" },
  { id: "f4", at: "2026-12-21T14:21:00+08:00", person: "00000000-0000-0000-0000-0000000000ec", text: "Priya S. uploaded a white card. Cobba is checking it" },
  { id: "f3", at: "2026-12-21T13:55:00+08:00", person: "00000000-0000-0000-0000-0000000000ed", text: "Sent Nathan B. the Mobe Pack by SMS and email" },
  { id: "f2", at: "2026-12-21T11:06:00+08:00", person: "00000000-0000-0000-0000-0000000000ea", text: "Riley B. arrived from Cobba Hire with 10 of 27 done" },
  { id: "f1", at: "2026-12-21T09:14:00+08:00", person: "00000000-0000-0000-0000-0000000000eb", text: "Filed Taylor R. drug and alcohol results" },
];

export const DEMO_ACTIVITY = [
  { id: 5, at: "2026-12-21T15:02:00+08:00", text: "Refined a search after strong replies", vacancy_id: V_SUP },
  { id: 4, at: "2026-12-21T14:58:00+08:00", text: "Jordan M. replied YES, form sent", vacancy_id: V_SUP },
  { id: 3, at: "2026-12-21T14:51:00+08:00", text: "New SEEK applicant screened: PASS ★★★★★", vacancy_id: V_SUP },
  { id: 2, at: "2026-12-21T14:44:00+08:00", text: "Ran 3 searches, 31 new people", vacancy_id: V_SUP },
  { id: 1, at: "2026-12-21T14:39:00+08:00", text: "Ad live on SEEK, your brand", vacancy_id: V_SUP },
];

export const DEMO_OVERVIEW_ACTIVITY = [
  { id: 11, at: "2026-12-21T15:02:00+08:00", text: "Read 325 CVs, 14 PASS, 52 HOLD" },
  { id: 12, at: "2026-12-21T14:58:00+08:00", text: "Sent 66 texts and emails, 14 replied YES" },
  { id: 13, at: "2026-12-21T14:51:00+08:00", text: "Sent 6 branded forms, 4 back" },
  { id: 14, at: "2026-12-21T14:44:00+08:00", text: "Sent 8 reference requests, 5 done" },
];

export const DEMO_DATES = [
  { ymd: "2026-12-22", day: "Tue", dm: "22/12" },
  { ymd: "2026-12-23", day: "Wed", dm: "23/12" },
  { ymd: "2026-12-24", day: "Thu", dm: "24/12" },
  { ymd: "2026-12-28", day: "Mon", dm: "28/12" },
  { ymd: "2026-12-29", day: "Tue", dm: "29/12" },
  { ymd: "2026-12-30", day: "Wed", dm: "30/12" },
  { ymd: "2027-01-04", day: "Mon", dm: "04/01" },
  { ymd: "2027-01-05", day: "Tue", dm: "05/01" },
];

export const DEMO_BUSY = ["2026-12-22 09:00", "2026-12-22 09:30", "2026-12-22 13:00"];

export const DEMO_STAGE_CANDIDATES: StageCandidate[] = [
  { id: "00000000-0000-0000-0000-0000000000s1", stage: "interested", headline: "Site Supervisor · 6 yrs · Perth WA", candidate: { id: "00000000-0000-0000-0000-0000000000g1", first_name: "Riley", last_initial: "B", headline: "Site Supervisor · 6 yrs · Perth WA", role: "Site Supervisor", location: "Perth WA" } },
  { id: "00000000-0000-0000-0000-0000000000s2", stage: "interested", headline: "Site Supervisor · 8 yrs · Kalgoorlie WA", candidate: { id: "00000000-0000-0000-0000-0000000000g2", first_name: "Quinn", last_initial: "H", headline: "Site Supervisor · 8 yrs · Kalgoorlie WA", role: "Site Supervisor", location: "Kalgoorlie WA" } },
  { id: "00000000-0000-0000-0000-0000000000s3", stage: "contacted", headline: "Site Supervisor · 5 yrs · Perth WA", candidate: { id: "00000000-0000-0000-0000-0000000000g3", first_name: "Avery", last_initial: "N", headline: "Site Supervisor · 5 yrs · Perth WA", role: "Site Supervisor", location: "Perth WA" } },
  { id: "00000000-0000-0000-0000-0000000000s4", stage: "contacted", headline: "Site Supervisor · 11 yrs · Bunbury WA", candidate: { id: "00000000-0000-0000-0000-0000000000g4", first_name: "Drew", last_initial: "C", headline: "Site Supervisor · 11 yrs · Bunbury WA", role: "Site Supervisor", location: "Bunbury WA" } },
  { id: "00000000-0000-0000-0000-0000000000s5", stage: "interested", headline: "Electrician · 7 yrs · Perth WA", candidate: { id: "00000000-0000-0000-0000-0000000000g5", first_name: "Jamie", last_initial: "L", headline: "Electrician · 7 yrs · Perth WA", role: "Electrician", location: "Perth WA" } },
  { id: "00000000-0000-0000-0000-0000000000s6", stage: "contacted", headline: "Electrician · 4 yrs · Perth WA", candidate: { id: "00000000-0000-0000-0000-0000000000g6", first_name: "Harper", last_initial: "W", headline: "Electrician · 4 yrs · Perth WA", role: "Electrician", location: "Perth WA" } },
  { id: "00000000-0000-0000-0000-0000000000s7", stage: "interested", headline: "Fitter · 5 yrs · Kalgoorlie WA", candidate: { id: "00000000-0000-0000-0000-0000000000g7", first_name: "Eden", last_initial: "R", headline: "Fitter · 5 yrs · Kalgoorlie WA", role: "Fitter", location: "Kalgoorlie WA" } },
  { id: "00000000-0000-0000-0000-0000000000s8", stage: "contacted", headline: "Fitter · 9 yrs · Perth WA", candidate: { id: "00000000-0000-0000-0000-0000000000g8", first_name: "Charlie", last_initial: "D", headline: "Fitter · 9 yrs · Perth WA", role: "Fitter", location: "Perth WA" } },
].map((row) => ({
  ...row,
  vacancyId: row.candidate.role === "Electrician" ? V_ELE : row.candidate.role === "Fitter" ? V_FIT : V_SUP,
}));

export const JORDAN_ID = DEMO_SHORTLIST[0].id;
