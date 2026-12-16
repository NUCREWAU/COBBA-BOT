import { CHECKLIST_ITEMS, type CheckValue } from "../checklist/catalog";
import {
  lastCallFlag,
  perthToday,
  scoreCandidate,
  shiftIso,
  type Score,
} from "../checklist/score";

/**
 * Fictional mobilisation workspace.
 * Counts of clients, mobe status, roles and red items follow the shape of the
 * live tracker. Every person, phone, email and referee here is invented.
 * Do not replace this with a real export.
 */

export const TENANT_ID = "11111111-1111-4111-8111-111111111111";
export const PACK_DESTINATION_EMAIL = "nate@nucrew.com.au";

export type MobeStatus = "Active" | "ON HOLD";

export type SampleCandidate = {
  id: string;
  fullName: string;
  mobeStatus: MobeStatus;
  consultant: string;
  client: string;
  clientDashboard: string;
  position: string;
  site: string;
  roster: string;
  startDate: string | null;
  payRate: number;
  chargeRate: number;
  allowances: string;
  ppeSize: string;
  email: string;
  mobile: string;
  address: string;
  emergencyContact: string;
  dateOfBirth: string;
  lastCallOn: string;
  lastCallBy: string;
  lastCallNote: string;
  lastCallFlag: string;
  dotCheckedOn: string | null;
  fitnessExpiry: string | null;
  packSentAt: string | null;
  jobadderId: string;
  checks: Record<string, CheckValue | null>;
  score: Score;
  staleDot: boolean;
};

export type SampleReference = {
  id: string;
  candidateId: string | null;
  refereeFullName: string;
  submittedAt: string | null;
  refereePosition: string;
  company: string;
  contactNumber: string;
  email: string;
  relationship: string;
  datesEmployed: string;
  wouldRehire: string;
  ratingReliability: string;
  ratingFitness: string;
  ratingQuality: string;
  leftOnGoodTerms: string;
  declarationConfirmed: boolean;
  syncStatus: string;
  archiveReason: string | null;
  tallyUrl: string | null;
};

export type SampleForm = {
  id: string;
  candidateId: string | null;
  fullName: string;
  submittedAt: string;
  mobile: string;
  email: string;
  whiteCardHeld: string;
  driversLicence: string;
  fatigue: string | null;
  medical: string;
  workingRights: string;
  npcStatus: string;
  shirtSize: string;
  referee1Name: string;
  referee1Company: string;
  referee1Mobile: string;
  referee1Email: string;
  referee2Name: string;
  referee2Company: string;
  referee2Mobile: string;
  referee2Email: string;
  declarationConfirmed: boolean;
  syncStatus: string;
  tallyUrl: string;
};

export type SampleWorkspace = {
  asOf: string;
  tenant: {
    id: string;
    name: string;
    slug: string;
    packDestinationEmail: string;
  };
  candidates: SampleCandidate[];
  references: SampleReference[];
  mcDriver: SampleForm[];
  allRole: SampleForm[];
};

const AVERY = "Avery Cole";
const MORGAN = "Morgan Hale";
const RILEY = "Riley Chen";

type Spec = {
  n: number;
  first: string;
  last: string;
  client: string;
  dashboard: string;
  site: string;
  position: string;
  status: MobeStatus;
  consultant: string;
  red: number;
  start: string | null;
  roster: string;
  staleDot?: boolean;
};

const SPECS: Spec[] = [
  spec(1, "Harper", "Quinn", "QUBE", "QUBE Bulk", "Port Hedland", "MC Road Train Driver", "Active", AVERY, 0, "2026-12-08", "2:1"),
  spec(2, "Elliot", "Marsh", "QUBE", "QUBE Bulk", "Port Hedland", "MC Road Train Driver", "Active", AVERY, 0, "2026-12-15", "2:1"),
  spec(3, "Sienna", "Blake", "QUBE", "QUBE Bulk", "Port Hedland", "MC Road Train Driver", "Active", AVERY, 0, "2026-12-18", "4:2"),
  spec(4, "Noah", "Perrin", "QUBE", "QUBE Bulk", "Port Hedland", "MC Road Train Driver", "Active", MORGAN, 0, "2027-01-06", "2:1"),
  spec(5, "Maya", "Okada", "QUBE", "QUBE Bulk", "Port Hedland", "MC Road Train Driver", "Active", MORGAN, 0, "2026-12-22", "2:1"),
  spec(6, "Luca", "Ferris", "QUBE", "QUBE Bulk", "Port Hedland", "MC Road Train Driver", "Active", AVERY, 1, "2026-12-11", "4:2"),
  spec(7, "Freya", "Dalton", "QUBE", "QUBE Bulk", "Port Hedland", "MC Road Train Driver", "Active", AVERY, 3, "2027-01-13", "2:1"),
  spec(8, "Hugo", "Nguyen", "QUBE", "QUBE Bulk", "Port Hedland", "MC Road Train Driver", "Active", MORGAN, 7, null, "8:6"),

  spec(9, "Isla", "Moretti", "MLG Oz", "MLG Oz", "Evolution", "Dump Truck Operator", "Active", AVERY, 15, "2026-12-04", "2:1"),
  spec(10, "Felix", "Adeyemi", "MLG Oz", "MLG Oz", "Cue", "Fixed Plant Operator", "Active", AVERY, 27, "2026-12-09", "4:2"),
  spec(11, "Clara", "Voss", "MLG Oz", "MLG Oz", "Cue", "MC Road Train Driver", "Active", MORGAN, 10, "2027-01-15", "2:1"),
  spec(12, "Jonah", "Pike", "MLG Oz", "MLG Oz", "Meeka", "Loader Operator", "ON HOLD", AVERY, 24, "2026-12-02", "4:2"),
  spec(13, "Eden", "Cho", "MLG Oz", "MLG Oz", "Paddington", "All-round Operator", "Active", MORGAN, 4, "2026-11-28", "2:1", true),
  spec(14, "Miles", "Hart", "MLG Oz", "MLG Oz", "Fortnum", "Production Loader Operator", "Active", AVERY, 23, "2027-01-07", "8:6"),
  spec(15, "Nora", "Belanger", "MLG Oz", "MLG Oz", "Granny Smith", "MC Road Train Driver", "Active", AVERY, 13, "2026-12-19", "2:1"),
  spec(16, "Theo", "Lang", "MLG Oz", "MLG Oz", "Higginsville", "MC Road Train Driver", "ON HOLD", MORGAN, 6, null, "4:2"),

  spec(17, "Oscar", "Ibarra", "Saltbush", "Saltbush", "BCN", "MC Road Train Driver", "Active", AVERY, 6, "2026-12-10", "2:1"),
  spec(18, "Lila", "Mensah", "Saltbush", "Saltbush", "BCN", "MC Road Train Driver", "Active", AVERY, 6, "2026-12-12", "4:2"),
  spec(19, "Caleb", "Frost", "Saltbush", "Saltbush", "Goldfields / BCN", "MC Road Train Driver", "ON HOLD", MORGAN, 20, "2026-12-01", "8:6"),
  spec(20, "Anika", "Rahman", "Saltbush", "Saltbush", "Goldfields - BCN", "MC Road Train Driver", "ON HOLD", AVERY, 18, "2027-01-11", "2:1"),
  spec(21, "Patrick", "Doyle", "Saltbush", "Saltbush", "KEP", "MC Road Train Driver", "Active", MORGAN, 1, "2026-12-14", "2:1"),
  spec(22, "Willa", "Santos", "Saltbush", "Saltbush", "KEP", "MC Road Train Driver", "Active", AVERY, 19, "2026-12-21", "4:2"),

  spec(23, "Rowan", "Hale", "Mineral Resources", "MinRes", "Hope Downs 4", "Dump Truck Operator", "Active", MORGAN, 2, "2026-12-07", "2:1"),
  spec(24, "Esme", "Carter", "Mineral Resources", "MinRes", "Hope Downs 4", "Fixed Plant Operator", "Active", AVERY, 3, "2026-12-17", "4:2"),
  spec(25, "Declan", "Brooks", "Mineral Resources", "MinRes", "Hope Downs", "Dump Truck Operator", "Active", MORGAN, 0, "2027-01-04", "2:1"),
  spec(26, "Priya", "Nair", "Mineral Resources", "MinRes", "Hope Downs", "All-round Operator", "Active", AVERY, 1, "2026-12-05", "2:1"),
  spec(27, "Callum", "Wright", "Mineral Resources", "MinRes", "Lamb Creek", "MC Road Train Driver", "ON HOLD", MORGAN, 24, "2026-12-03", "8:6"),
  spec(28, "Nina", "Kowalski", "Mineral Resources", "MinRes", "Roy Hill", "Production Loader Operator", "Active", AVERY, 2, "2027-01-18", "2:1"),
  spec(29, "Jasper", "Holt", "Mineral Resources", "MinRes", "Roy Hill", "Dozer Operator", "Active", MORGAN, 2, "2026-12-20", "4:2"),

  spec(30, "Amina", "Diallo", "Hamptons", "Hamptons", "Carosue Dam", "Loader Operator", "Active", AVERY, 6, "2026-12-13", "2:1"),
  spec(31, "Lewis", "Grant", "Hamptons", "Hamptons", "Carosue Dam", "Fixed Plant Operator", "Active", MORGAN, 0, "2027-01-09", "4:2"),
  spec(32, "Tessa", "Byrne", "Hamptons", "Hamptons", "Carosue Dam", "Dump Truck Operator", "Active", AVERY, 10, "2026-12-06", "2:1"),

  spec(33, "Soren", "Pell", "Winyama", "Winyama", "Paraburdoo", "Dump Truck Operator", "Active", RILEY, 6, "2026-12-23", "2:1"),
];

function spec(
  n: number,
  first: string,
  last: string,
  client: string,
  dashboard: string,
  site: string,
  position: string,
  status: MobeStatus,
  consultant: string,
  red: number,
  start: string | null,
  roster: string,
  staleDot = false,
): Spec {
  return {
    n,
    first,
    last,
    client,
    dashboard,
    site,
    position,
    status,
    consultant,
    red,
    start,
    roster,
    staleDot,
  };
}

const NOTES = [
  "Confirmed the start date and asked for the licence photo.",
  "Replied to the morning text. Documents coming today.",
  "Booked the medical for tomorrow morning.",
  "Left a voicemail about the second reference.",
  "Candidate asked to move the induction to next week.",
  "Chased the police check receipt.",
  "Site form sent back unsigned.",
  "PPE size confirmed. Shirt is a large.",
  "Waiting on the lab result before the pack can go.",
  "Asked for a clearer photo of the white card.",
  "Reference one answered. Reference two has not.",
  "Put the mobe on hold at the client's request.",
  "Flight details resent after the app login failed.",
  "Candidate is on a course until Friday.",
  "DOT receipt is older than a month. Needs a new check.",
  "Happy with the roster. Start stands.",
  "No answer this morning. Text queued for 7am.",
  "Medical clinic confirmed the booking.",
  "Client asked for one more ticket before site access.",
  "Explained the pack list. Will upload tonight.",
  "Second referee asked us to call after 3pm.",
  "Induction link opened. Not finished yet.",
  "Payroll details checked and filed.",
  "Requested a new national police check.",
  "All clear to travel. Waiting on one form.",
  "Called about the fitness-to-drive appointment.",
  "On hold while the client confirms the roster.",
  "Sent the village rules form again.",
  "Licence classes match the role.",
  "Asked for emergency contact details.",
  "Start date moved to the new year.",
  "Short call. Will finish the site forms tonight.",
  "Confirmed shirt and boot size for the store.",
];

const KNOCKOUT_FIRST = [
  "npc_stat_dec",
  "reference_2",
  "reference_1",
  "medical_results",
  "medical_booking",
  "dot_check",
  "site_inductions",
  "ppe_issued",
  "mobilisation_pack_sent",
  "client_site_access_approval",
  "lab_das",
  "vevo_check",
  "white_card",
  "drivers_licence",
  "wa_fatigue",
  "fitness_to_drive",
  "passport_birth_certificate",
  "pid_headshot",
  "tickets_and_licences",
  "travel_flights_accommodation",
  "employment_contract",
  "astute_payroll",
  "atd",
  "whs_handbook",
  "letter_of_offer",
  "site_specific_forms",
];

const SIZES = ["S", "M", "L", "XL", "2XL"];

const REF_FIRST = [
  "Blair", "Casey", "Drew", "Greer", "Hayden", "Indigo", "Jules", "Kerry",
  "Lane", "Marlow", "Ned", "Oakley", "Perry", "Reese", "Shay", "Tate",
  "Val", "Winter", "Yves", "Arden",
];
const REF_LAST = [
  "Abbott", "Borges", "Costa", "Duarte", "Ellis", "Fong", "Gupta", "Huang",
  "Ito", "Jensen", "Kapoor", "Lombardi", "Meyer", "Novak", "Okonkwo", "Park",
  "Quint", "Rossi", "Sato", "Tran", "Unger", "Vega", "Walsh", "Xu", "Young",
  "Zimmerman",
];
const COMPANIES = [
  "Pilbara Haulage",
  "Desert Plant Hire",
  "West Coast Drilling",
  "Spinifex Maintenance",
  "Harbour Logistics",
  "Range Civil",
  "Open Cut Services",
  "Workshop Nine",
  "Northern Workshops",
  "Bulk Fleet Co",
];

export function candidateId(n: number) {
  return `22222222-2222-4222-8222-${String(n).padStart(12, "0")}`;
}
export function referenceId(n: number) {
  return `33333333-3333-4333-8333-${String(n).padStart(12, "0")}`;
}
export function mcId(n: number) {
  return `44444444-4444-4444-8444-${String(n).padStart(12, "0")}`;
}
export function allRoleId(n: number) {
  return `55555555-5555-4555-8555-${String(n).padStart(12, "0")}`;
}

function blankChecks(): Record<string, CheckValue | null> {
  return Object.fromEntries(CHECKLIST_ITEMS.map((entry) => [entry.key, null]));
}

function formsFor(row: Spec) {
  if (row.dashboard === "MLG Oz") {
    const keys = ["mlg_ced", "mlg_online_inductions", "mlg_labour_hire_table"];
    if (row.site === "Higginsville" || row.site === "Meeka") {
      keys.push("westgold_fm015", "westgold_fm143", "wapol_e18");
    }
    if (row.site === "Evolution") keys.push("evolution_health_declaration");
    if (row.site === "Paddington") keys.push("norton_induction");
    if (row.site === "Fortnum") {
      keys.push("gold_fields_health_declaration", "gold_fields_site_access");
    }
    if (row.site === "Granny Smith") keys.push("gra_ohs_fm097");
    if (row.site === "Cue") keys.push("sigm_site_access");
    return keys;
  }
  if (row.dashboard === "Saltbush") {
    return [
      "sb_hr_form_004",
      "sb_hr_form_001",
      "statutory_declaration_wa",
      "bcn_adm_frm_1203",
      "bcn_whs_frm_0015",
      "frm_s_vau_co_45",
    ];
  }
  if (row.dashboard === "MinRes") {
    return ["mrl_medical_declaration", "commonwealth_stat_dec", "inx_company_change"];
  }
  if (row.dashboard === "Hamptons") {
    return [
      "hamptons_contractor_details",
      "hamptons_genesis",
      "nsr_cdo",
      "nsr_declaration_pending_npc",
      "nsr_ohs001b",
      "nsr_site_access_medical",
      "nsr_medical_questionnaire",
    ];
  }
  if (row.dashboard === "Winyama") return ["winyama_onboarding"];
  return [];
}

function isMc(position: string) {
  return /(?:^|[^a-z0-9_])mc(?:[^a-z0-9_]|$)|road train|side tipper|water ?cart/i.test(
    position,
  );
}

function knockoutOrder() {
  const rest = CHECKLIST_ITEMS.map((entry) => entry.key).filter(
    (key) => key !== "registration_form" && !KNOCKOUT_FIRST.includes(key),
  );
  return [...KNOCKOUT_FIRST, ...rest, "registration_form"];
}

const ORDER = knockoutOrder();

function scoreOf(
  row: Spec,
  checks: Record<string, CheckValue | null>,
  dotCheckedOn: string | null,
  asOf: string,
) {
  return scoreCandidate({
    client: row.client,
    clientDashboard: row.dashboard,
    position: row.position,
    checks,
    dotCheckedOn,
    asOf,
  });
}

function fillChecks(row: Spec, asOf: string) {
  const checks = blankChecks();
  const qube = row.client.toLowerCase().includes("qube") || row.dashboard === "QUBE Bulk";
  const mc = isMc(row.position);
  if (qube) {
    for (const entry of CHECKLIST_ITEMS) {
      checks[entry.key] = entry.qube ? "YES" : "N/A";
    }
  } else {
    for (const entry of CHECKLIST_ITEMS) {
      if (entry.rule === "core" || entry.rule === "hampton_skip" || entry.rule === "mc_only") {
        checks[entry.key] = "YES";
      }
    }
    if (!mc) checks.wa_fatigue = "N/A";
    if (mc) checks.fitness_to_drive = "YES";
    for (const key of formsFor(row)) checks[key] = "YES";
    if (row.dashboard === "Hamptons") checks.client_site_access_approval = null;
  }

  let dotCheckedOn: string | null = null;
  if (checks.dot_check === "YES") {
    dotCheckedOn = row.staleDot ? shiftIso(asOf, -45) : shiftIso(asOf, -6);
  }

  let guard = 0;
  while (scoreOf(row, checks, dotCheckedOn, asOf).redCount < row.red) {
    const key = ORDER.find((candidate) => {
      const next = { ...checks, [candidate]: "NO" as CheckValue };
      const before = scoreOf(row, checks, dotCheckedOn, asOf).redCount;
      const after = scoreOf(row, next, dotCheckedOn, asOf).redCount;
      return after === before + 1;
    });
    if (!key) {
      throw new Error(`Cannot reach red ${row.red} for ${row.first} ${row.last}`);
    }
    checks[key] = "NO";
    if (key === "dot_check") dotCheckedOn = null;
    if (++guard > 120) throw new Error(`Knockout overflow for ${row.first}`);
  }

  const score = scoreOf(row, checks, dotCheckedOn, asOf);
  if (score.redCount !== row.red) {
    throw new Error(
      `${row.first} ${row.last} scored ${score.redCount}, wanted ${row.red}`,
    );
  }
  return { checks, dotCheckedOn, score };
}

function callOffset(index: number) {
  if (index < 17) return 0;
  if (index < 22) return -1;
  if (index < 25) return -2;
  if (index < 28) return -7;
  if (index < 30) return -6;
  if (index === 30) return -16;
  if (index === 31) return -26;
  return -8;
}

function referee(n: number, slot: number) {
  const i = (n * 3 + slot * 7) % REF_FIRST.length;
  const j = (n * 5 + slot * 3) % REF_LAST.length;
  const company = COMPANIES[(n + slot) % COMPANIES.length];
  const first = REF_FIRST[i];
  const last = REF_LAST[j];
  return {
    name: `${first} ${last}`,
    company,
    position: slot === 0 ? "Supervisor" : "Site superintendent",
    mobile: `0488${String(100000 + n * 10 + slot).slice(-6)}`,
    email: `${first}.${last}@example.com`.toLowerCase(),
  };
}

export function buildWorkspace(asOf = perthToday()): SampleWorkspace {
  const candidates: SampleCandidate[] = SPECS.map((row, index) => {
    const { checks, dotCheckedOn, score } = fillChecks(row, asOf);
    const ready = score.ready;
    const fullName = `${row.first} ${row.last}`;
    return {
      id: candidateId(row.n),
      fullName,
      mobeStatus: row.status,
      consultant: row.consultant,
      client: row.client,
      clientDashboard: row.dashboard,
      position: row.position,
      site: row.site,
      roster: row.roster,
      startDate: row.start,
      payRate: 48 + (row.n % 8) * 2.5,
      chargeRate: Math.round((48 + (row.n % 8) * 2.5) * 1.72 * 100) / 100,
      allowances: row.roster === "2:1" ? "Site allowance" : "Site allowance, travel",
      ppeSize: SIZES[row.n % SIZES.length],
      email: `${row.first}.${row.last}@example.com`.toLowerCase(),
      mobile: `04${String(row.n).padStart(8, "0")}`,
      address: `${20 + row.n} Example Road, Perth WA 6000`,
      emergencyContact: `Pat Sample, 0499${String(row.n).padStart(6, "0")}`,
      dateOfBirth: `${1978 + (row.n % 16)}-${String((row.n % 12) + 1).padStart(2, "0")}-15`,
      lastCallOn: shiftIso(asOf, callOffset(index)),
      lastCallBy: row.consultant,
      lastCallNote: NOTES[index] ?? "Checked in.",
      lastCallFlag: lastCallFlag(shiftIso(asOf, callOffset(index)), asOf),
      dotCheckedOn,
      fitnessExpiry: checks.fitness_to_drive === "YES" ? shiftIso(asOf, 180) : null,
      packSentAt: ready ? `${shiftIso(asOf, -1)}T06:30:00+08:00` : null,
      jobadderId: `JA-${1000 + row.n}`,
      checks,
      score,
      staleDot: row.staleDot === true,
    };
  });

  const withRefs = candidates.filter((row) => row.score.redCount <= 3);
  const references: SampleReference[] = [];
  let refN = 1;
  for (const row of withRefs) {
    for (const slot of [0, 1]) {
      const person = referee(Number(row.id.slice(-2)), slot);
      references.push({
        id: referenceId(refN),
        candidateId: row.id,
        refereeFullName: person.name,
        submittedAt: `${shiftIso(asOf, -((refN % 9) + 1))}T0${2 + (slot % 5)}:15:00+08:00`,
        refereePosition: person.position,
        company: person.company,
        contactNumber: person.mobile,
        email: person.email,
        relationship: slot === 0 ? "Direct supervisor" : "Site supervisor",
        datesEmployed: "Mar 2023 to Aug 2025",
        wouldRehire: "Yes",
        ratingReliability: "5",
        ratingFitness: "5",
        ratingQuality: "4",
        leftOnGoodTerms: "Yes",
        declarationConfirmed: true,
        syncStatus: "Active - Mobilisation",
        archiveReason: null,
        tallyUrl: `https://tally.so/r/sample-reference-check?ref=${refN}`,
      });
      refN += 1;
    }
  }
  for (let extra = 0; extra < 20; extra += 1) {
    const person = referee(80 + extra, extra % 2);
    const archived = extra >= 16;
    const blankSync = extra >= 12 && extra < 16;
    references.push({
      id: referenceId(refN),
      candidateId: null,
      refereeFullName: person.name,
      submittedAt: blankSync ? null : `${shiftIso(asOf, -20 - extra)}T04:00:00+08:00`,
      refereePosition: person.position,
      company: person.company,
      contactNumber: person.mobile,
      email: person.email,
      relationship: "Former supervisor",
      datesEmployed: "Jan 2022 to Jun 2024",
      wouldRehire: archived ? "No" : "Yes",
      ratingReliability: "4",
      ratingFitness: "4",
      ratingQuality: "4",
      leftOnGoodTerms: archived ? "No" : "Yes",
      declarationConfirmed: !blankSync,
      syncStatus: archived ? "Archived - Not on Mobilisation" : blankSync ? "" : "Active - Mobilisation",
      archiveReason: archived ? "Not on an open mobilisation" : null,
      tallyUrl: blankSync ? null : `https://tally.so/r/sample-reference-check?ref=${refN}`,
    });
    refN += 1;
  }

  const mcTargets = candidates
    .filter((row) => isMc(row.position))
    .sort((a, b) => a.score.redCount - b.score.redCount)
    .slice(0, 6);
  const mcDriver: SampleForm[] = mcTargets.map((row, index) =>
    formRow(mcId(index + 1), row, asOf, "https://tally.so/r/sample-mc-driver"),
  );
  for (let extra = 0; extra < 5; extra += 1) {
    mcDriver.push(
      orphanForm(
        mcId(7 + extra),
        extra,
        asOf,
        "https://tally.so/r/sample-mc-driver",
        true,
      ),
    );
  }

  const allTargets = candidates
    .filter((row) => !isMc(row.position))
    .sort((a, b) => a.score.redCount - b.score.redCount)
    .slice(0, 12);
  const allRole: SampleForm[] = allTargets.map((row, index) =>
    formRow(allRoleId(index + 1), row, asOf, "https://tally.so/r/sample-all-role"),
  );
  for (let extra = 0; extra < 5; extra += 1) {
    allRole.push(
      orphanForm(
        allRoleId(13 + extra),
        extra,
        asOf,
        "https://tally.so/r/sample-all-role",
        false,
      ),
    );
  }

  return {
    asOf,
    tenant: {
      id: TENANT_ID,
      name: "NUCREW",
      slug: "nucrew",
      packDestinationEmail: PACK_DESTINATION_EMAIL,
    },
    candidates,
    references,
    mcDriver,
    allRole,
  };
}

function formRow(id: string, row: SampleCandidate, asOf: string, url: string): SampleForm {
  const n = Number(row.id.slice(-2));
  const one = referee(n, 0);
  const two = referee(n, 1);
  const mc = isMc(row.position);
  return {
    id,
    candidateId: row.id,
    fullName: row.fullName,
    submittedAt: `${shiftIso(asOf, -((n % 6) + 1))}T08:40:00+08:00`,
    mobile: row.mobile,
    email: row.email,
    whiteCardHeld: "Yes",
    driversLicence: mc ? "Australian MC" : "Australian HR",
    fatigue: mc ? "Yes" : null,
    medical: "Current",
    workingRights: "Australian citizen",
    npcStatus: "Current",
    shirtSize: row.ppeSize,
    referee1Name: one.name,
    referee1Company: `${one.company}, ${one.position}`,
    referee1Mobile: one.mobile,
    referee1Email: one.email,
    referee2Name: two.name,
    referee2Company: `${two.company}, ${two.position}`,
    referee2Mobile: two.mobile,
    referee2Email: two.email,
    declarationConfirmed: true,
    syncStatus: "Active - Mobilisation",
    tallyUrl: `${url}?candidate=${n}`,
  };
}

function orphanForm(
  id: string,
  extra: number,
  asOf: string,
  url: string,
  mc: boolean,
): SampleForm {
  const person = referee(60 + extra, 0);
  const two = referee(60 + extra, 1);
  return {
    id,
    candidateId: null,
    fullName: person.name,
    submittedAt: `${shiftIso(asOf, -30 - extra)}T09:00:00+08:00`,
    mobile: person.mobile,
    email: person.email,
    whiteCardHeld: "Yes",
    driversLicence: mc ? "Australian MC" : "Australian C",
    fatigue: mc ? "Yes" : null,
    medical: "Current",
    workingRights: "Australian citizen",
    npcStatus: "Pending",
    shirtSize: "L",
    referee1Name: person.name,
    referee1Company: person.company,
    referee1Mobile: person.mobile,
    referee1Email: person.email,
    referee2Name: two.name,
    referee2Company: two.company,
    referee2Mobile: two.mobile,
    referee2Email: two.email,
    declarationConfirmed: true,
    syncStatus: "Active - Mobilisation",
    tallyUrl: `${url}?unmatched=${extra + 1}`,
  };
}

let cached: SampleWorkspace | null = null;

export function getSampleWorkspace() {
  const asOf = perthToday();
  if (!cached || cached.asOf !== asOf) cached = buildWorkspace(asOf);
  return cached;
}
