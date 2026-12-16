/**
 * Checklist catalog for one mobilisation.
 *
 * Column keys match candidates.* in supabase/migrations.
 * Rules reproduce the Softr / Airtable formulas:
 * - QUBE (client contains "qube", or client dashboard is "QUBE Bulk") tracks 8 items.
 *   Everything else on a QUBE line is N/A and does not affect the score.
 * - Otherwise the denominator starts at 26.
 *   WA Fatigue is included only for MC-driver roles.
 *   Client Site Access Approval is dropped for Hamptons.
 *   Each client site form counts only when it has a value, except Saltbush blanks
 *   count as NO, and the NSR medical questionnaire counts for every Hamptons line.
 * - MC-driver roles match: a standalone "mc", "road train", "side tipper", or "water cart".
 *   The MC-only lines are WA Fatigue, Fitness to Drive, and the licence (labelled MC licence).
 * - DOT Check counts as YES only when the check date is within the last 30 days.
 */

export type CheckValue = "YES" | "NO" | "N/A";

export type ItemRule =
  | "core"
  | "mc_only"
  | "hampton_skip"
  | "saltbush"
  | "site_optional"
  | "mc_optional"
  | "hampton_or_set"
  | "display_only";

export type SectionId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type ChecklistItem = {
  key: string;
  label: string;
  section: SectionId;
  sort: number;
  rule: ItemRule;
  /** One of the 8 items QUBE actually tracks. */
  qube: boolean;
  /** Label used on MC-driver roles. */
  mcLabel?: string;
};

export const SECTIONS: { id: SectionId; kicker: string; label: string }[] = [
  { id: 1, kicker: "01", label: "Engagement" },
  { id: 2, kicker: "02", label: "References" },
  { id: 3, kicker: "03", label: "Client site forms" },
  { id: 4, kicker: "04", label: "Medicals" },
  { id: 5, kicker: "05", label: "Tickets and licences" },
  { id: 6, kicker: "06", label: "Identity and right to work" },
  { id: 7, kicker: "07", label: "Pack and logistics" },
];

function item(
  key: string,
  label: string,
  section: SectionId,
  sort: number,
  rule: ItemRule,
  qube = false,
  mcLabel?: string,
): ChecklistItem {
  return { key, label, section, sort, rule, qube, mcLabel };
}

export const CHECKLIST_ITEMS: ChecklistItem[] = [
  item("registration_form", "Registration Form", 1, 10, "core", true),
  item("letter_of_offer", "Letter of Offer", 1, 20, "core"),
  item("employment_contract", "Employment Contract", 1, 30, "core"),
  item("astute_payroll", "Astute Payroll", 1, 40, "core"),
  item("atd", "ATD", 1, 50, "core"),
  item("whs_handbook", "WHS Handbook", 1, 60, "core"),

  item("reference_1", "Reference 1", 2, 10, "core", true),
  item("reference_2", "Reference 2", 2, 20, "core", true),

  item("site_specific_forms", "Site-specific forms", 3, 10, "core"),
  item("site_inductions", "Site Inductions", 3, 20, "core"),
  item("client_site_access_approval", "Client Site Access Approval", 3, 30, "hampton_skip"),
  item("mlg_ced", "MLG CED", 3, 40, "site_optional"),
  item("mlg_online_inductions", "MLG Online Inductions", 3, 50, "site_optional"),
  item(
    "evolution_health_declaration",
    "Evolution Health Declaration (MGO_OHS_FRM_0014 v3.1)",
    3,
    60,
    "site_optional",
  ),
  item(
    "gold_fields_health_declaration",
    "Gold Fields Health Declaration (GFA-SUS-FM144 v2.0)",
    3,
    70,
    "site_optional",
  ),
  item("gold_fields_site_access", "Gold Fields Site Access Forms", 3, 80, "site_optional"),
  item(
    "norton_induction",
    "Norton Induction Request Form (NGF-WHS-TRG-FRM-079_2)",
    3,
    90,
    "site_optional",
  ),
  item("norton_medical_declaration", "Norton Medical Declaration", 3, 100, "display_only"),
  item("westgold_fm015", "Westgold FM015 Site Access Request", 3, 110, "site_optional"),
  item(
    "westgold_fm143",
    "Westgold FM143 Third Party Consent to Disclose NPC Information",
    3,
    120,
    "site_optional",
  ),
  item("wapol_e18", "WAPOL E18 Release of Information Consent Form", 3, 130, "site_optional"),
  item(
    "hamptons_contractor_details",
    "Hamptons Contractor Details Form (HR-013 v2)",
    3,
    140,
    "site_optional",
  ),
  item("hamptons_genesis", "Hamptons Genesis Contractor Form", 3, 150, "site_optional"),
  item(
    "nsr_cdo",
    "NSR CDO Site Entry and Induction Request Form",
    3,
    160,
    "site_optional",
  ),
  item(
    "nsr_declaration_pending_npc",
    "NSR Declaration Pending Police Clearance",
    3,
    170,
    "site_optional",
  ),
  item(
    "nsr_ohs001b",
    "NSR OHS001B Prescribed and OTC Medication Declaration",
    3,
    180,
    "site_optional",
  ),
  item(
    "nsr_site_access_medical",
    "NSR Site Access Personal Medical Details",
    3,
    190,
    "site_optional",
  ),
  item("nsr_medical_questionnaire", "NSR Medical Questionnaire", 3, 200, "hampton_or_set"),
  item("sigm_site_access", "SIGM Site Access Notification Form", 3, 210, "site_optional"),
  item(
    "sigm_visitors",
    "SIGM Visitors and Short-term Access Induction Assessment",
    3,
    220,
    "site_optional",
  ),
  item("fm077", "FM077 Travel and Accommodation Request", 3, 230, "site_optional"),
  item("fm022", "FM022 Stat Dec Pending NPC", 3, 240, "site_optional"),
  item("gra_ohs_fm097", "GRA-OHS-FM097 GSM Health Declaration", 3, 250, "site_optional"),
  item("sig_esd_fm111", "SIG-ESD-FM111 Visitors Site Access Form", 3, 260, "site_optional"),
  item(
    "empl_adm_frm_001",
    "EMPL_ADM_FRM_001 Site Entry and Travel Request",
    3,
    270,
    "site_optional",
  ),
  item("empl_adm_frm_003", "EMPL_ADM_FRM_003 Medical Declaration", 3, 280, "site_optional"),
  item("obm_hse_frm_011", "OBM-HSE-FRM-011 Site Entry Request", 3, 290, "site_optional"),
  item("obm_hlt_frm_001", "OBM-HLT-FRM-001 Medical Declaration", 3, 300, "site_optional"),
  item(
    "obm_hse_frm_020",
    "OBM-HSE-FRM-020 Village Rules Acknowledgement",
    3,
    310,
    "site_optional",
  ),
  item("obm_hse_frm_035", "OBM-HSE-FRM-035 Village Gym Rules", 3, 320, "site_optional"),
  item("obm_statutory_declaration", "OBM Statutory Declaration", 3, 330, "site_optional"),
  item(
    "site_008a",
    "SITE-008a-F Contractor Visitor Site Entry Request",
    3,
    340,
    "site_optional",
  ),
  item("hs_009", "HS-009-F Contractor Medical Declaration", 3, 350, "site_optional"),
  item("hs_055", "HS-055-F Site Access Personal Medical Details", 3, 360, "site_optional"),
  item(
    "nto_site_access",
    "Site Access Request (NTO-SWM-FM-70-10618)",
    3,
    370,
    "site_optional",
  ),
  item(
    "nap_privacy_consent",
    "Privacy Consent (NAP-HRM-FM-70-21377)",
    3,
    380,
    "site_optional",
  ),
  item("ncchc_consent", "NCCHC Consent", 3, 390, "site_optional"),
  item(
    "aboriginal_land_rules",
    "Working on Aboriginal Land Rules of Conduct (CLC)",
    3,
    400,
    "site_optional",
  ),
  item(
    "mrl_medical_declaration",
    "MRL-SAF-FRM-0126_01 Contractor Labour Hire Medical Declaration",
    3,
    410,
    "site_optional",
  ),
  item(
    "commonwealth_stat_dec",
    "Commonwealth Stat Dec - Criminal Convictions",
    3,
    420,
    "site_optional",
  ),
  item("inx_company_change", "INX Company Change Form", 3, 430, "display_only"),
  item(
    "sb_hr_form_004",
    "SB-HR-FORM-004 SBC Contractor Employee Details",
    3,
    440,
    "saltbush",
  ),
  item(
    "sb_hr_form_001",
    "SB-HR-FORM-001 Personal Health Declaration",
    3,
    450,
    "saltbush",
  ),
  item("statutory_declaration_wa", "Statutory Declaration (WA)", 3, 460, "saltbush"),
  item(
    "bcn_adm_frm_1203",
    "BCN-ADM-FRM-1203 Jaurdi Site Access Form",
    3,
    470,
    "saltbush",
  ),
  item("bcn_whs_frm_0015", "BCN-WHS-FRM-0015 Medical Declaration", 3, 480, "saltbush"),
  item(
    "frm_s_vau_co_45",
    "FRM-S-VAU-CO-45 Site Entry Form (GMD Update)",
    3,
    490,
    "saltbush",
  ),
  item(
    "winyama_onboarding",
    "Winyama Employee Onboarding Form (C00-PS-00-400-1000X)",
    3,
    500,
    "site_optional",
  ),
  item("jws_medical_declaration", "JWS Medical Declaration Form", 3, 510, "site_optional"),
  item("jws_myleave", "JWS MyLeave Registration Form", 3, 520, "site_optional"),
  item("jws_new_staff", "JWS New Staff Employment Details", 3, 530, "site_optional"),
  item("jws_uniform", "JWS New Starter Uniform Order Form", 3, 540, "site_optional"),
  item(
    "mlg_labour_hire_table",
    "MLG Labour Hire Information Table",
    3,
    550,
    "display_only",
  ),

  item("medical_booking", "Medical Booking", 4, 10, "core"),
  item("medical_results", "Medical Results", 4, 20, "core"),
  item("lab_das", "Lab DAS", 4, 30, "core"),
  item(
    "fitness_to_drive",
    "Fitness to Drive / Commercial Drivers Medical",
    4,
    40,
    "mc_optional",
  ),

  item("tickets_and_licences", "Tickets and Licences", 5, 10, "core"),
  item("white_card", "White Card (front and back)", 5, 20, "core"),
  item("drivers_licence", "Driver's Licence (front and back)", 5, 30, "core", false, "MC licence"),
  item("wa_fatigue", "WA Fatigue Management Certificate", 5, 40, "mc_only"),
  item("dot_check", "DOT Check", 5, 50, "core"),

  item("passport_birth_certificate", "Passport / Birth Certificate", 6, 10, "core", true),
  item("pid_headshot", "PID / Headshot", 6, 20, "core", true),
  item("npc_stat_dec", "NPC / Stat Dec", 6, 30, "core", true),
  item("vevo_check", "VEVO Check", 6, 40, "core", true),

  item("ppe_issued", "PPE Issued", 7, 10, "core"),
  item("travel_flights_accommodation", "Travel / Flights / Accommodation", 7, 20, "core"),
  item("mobilisation_pack_sent", "Mobilisation Pack Sent", 7, 30, "core", true),
];

export const CHECKLIST_KEYS = CHECKLIST_ITEMS.map((item) => item.key);

export function itemByKey(key: string) {
  return CHECKLIST_ITEMS.find((item) => item.key === key);
}
