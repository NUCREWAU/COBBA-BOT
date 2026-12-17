export const FIELD_KINDS = ["text", "date", "choice", "yesno", "signature", "file", "note"] as const;

export type FieldKind = (typeof FIELD_KINDS)[number];

export type FormField = {
  key: string;
  label: string;
  kind: FieldKind;
  required: boolean;
  options?: string[];
  whenYes?: string;
};

export type FormSection = {
  key: string;
  title: string;
  itemKind: "task" | "document";
  fields: FormField[];
};

const STATES = ["ACT", "NSW", "NT", "QLD", "SA", "TAS", "VIC", "WA"];

function field(
  key: string,
  label: string,
  kind: FieldKind,
  required = true,
  extra?: Pick<FormField, "options" | "whenYes">,
): FormField {
  return { key, label, kind, required, ...extra };
}

const MASTER: FormSection[] = [
  {
    key: "personal",
    title: "Personal details",
    itemKind: "task",
    fields: [
      field("given", "Given name", "text"),
      field("surname", "Surname", "text"),
      field("preferred", "Preferred name", "text", false),
      field("dob", "Date of birth", "date"),
      field("mobile", "Mobile", "text"),
      field("email", "Email", "text"),
    ],
  },
  {
    key: "registration",
    title: "Registration",
    itemKind: "document",
    fields: [
      field("front", "Registration document, front", "file"),
      field("back", "Registration document, back", "file", false),
    ],
  },
  {
    key: "address",
    title: "Address",
    itemKind: "task",
    fields: [
      field("line", "Street address", "text"),
      field("suburb", "Suburb", "text"),
      field("state", "State", "choice", true, { options: STATES }),
      field("postcode", "Postcode", "text"),
    ],
  },
  {
    key: "emergency",
    title: "Emergency contact",
    itemKind: "task",
    fields: [
      field("name", "Contact name", "text"),
      field("relationship", "Relationship", "text"),
      field("mobile", "Mobile", "text"),
    ],
  },
  {
    key: "right_to_work",
    title: "Right to work",
    itemKind: "document",
    fields: [
      field("basis", "Right to work in Australia", "choice", true, {
        options: ["Australian citizen", "Permanent resident", "Visa holder"],
      }),
      field("visa", "Visa subclass, if you hold one", "text", false),
      field("expiry", "Visa expiry, if you hold one", "date", false),
      field("front", "Passport, visa or citizenship document, front", "file"),
      field("back", "Back, if it is a separate photo", "file", false),
    ],
  },
  {
    key: "tfn",
    title: "TFN declaration",
    itemKind: "task",
    fields: [
      field("quote", "Tax file number", "choice", true, {
        options: [
          "I am quoting my tax file number",
          "I choose not to quote a tax file number",
          "I have applied for a tax file number",
        ],
      }),
      field("tfn", "Tax file number", "text", false),
      field("threshold", "Claim the tax-free threshold", "yesno"),
      field("declare", "I declare that these tax file number details are true, or that I have chosen not to quote one.", "note"),
    ],
  },
  {
    key: "super",
    title: "Super choice",
    itemKind: "task",
    fields: [
      field("choice", "Super fund", "choice", true, { options: ["My existing fund", "My employer's default fund"] }),
      field("fund", "Fund name", "text", false),
      field("usi", "Unique superannuation identifier", "text", false),
      field("member", "Member number", "text", false),
    ],
  },
  {
    key: "bank",
    title: "Bank details",
    itemKind: "task",
    fields: [
      field("name", "Account name", "text"),
      field("bsb", "BSB", "text"),
      field("account", "Account number", "text"),
    ],
  },
  {
    key: "licence",
    title: "Drivers licence",
    itemKind: "document",
    fields: [
      field("class", "Licence class", "text"),
      field("expiry", "Expiry", "date"),
      field("state", "State", "choice", true, { options: STATES }),
      field("front", "Front", "file"),
      field("back", "Back, if it is a separate photo", "file", false),
    ],
  },
  {
    key: "tickets",
    title: "Tickets and licences",
    itemKind: "document",
    fields: [
      field("t1_name", "Ticket 1 name, such as HR, White Card or VOC", "text"),
      field("t1_expiry", "Ticket 1 expiry", "date"),
      field("t1_front", "Ticket 1 front", "file"),
      field("t1_back", "Ticket 1 back, if it is a separate photo", "file", false),
      field("t2_name", "Ticket 2 name", "text", false),
      field("t2_expiry", "Ticket 2 expiry", "date", false),
      field("t2_front", "Ticket 2 front", "file", false),
      field("t2_back", "Ticket 2 back, if it is a separate photo", "file", false),
      field("t3_name", "Ticket 3 name", "text", false),
      field("t3_expiry", "Ticket 3 expiry", "date", false),
      field("t3_front", "Ticket 3 front", "file", false),
      field("t3_back", "Ticket 3 back, if it is a separate photo", "file", false),
    ],
  },
  {
    key: "references",
    title: "Referee details",
    itemKind: "task",
    fields: [
      field("r1_first", "Referee 1 first name", "text"),
      field("r1_surname", "Referee 1 surname", "text"),
      field("r1_company", "Referee 1 company", "text"),
      field("r1_position", "Referee 1 position", "text"),
      field("r1_email", "Referee 1 email", "text"),
      field("r1_mobile", "Referee 1 mobile", "text", false),
      field("r2_first", "Referee 2 first name", "text"),
      field("r2_surname", "Referee 2 surname", "text"),
      field("r2_company", "Referee 2 company", "text"),
      field("r2_position", "Referee 2 position", "text"),
      field("r2_email", "Referee 2 email", "text"),
      field("r2_mobile", "Referee 2 mobile", "text", false),
    ],
  },
  {
    key: "medical",
    title: "Medical declaration",
    itemKind: "task",
    fields: [
      field("fit", "I am fit for the duties of this role", "yesno"),
      field("condition", "I have a condition that could affect my safety at work", "yesno"),
      field("condition_detail", "Describe that condition", "text", false, { whenYes: "condition" }),
      field("medication", "I take medication that could affect my safety at work", "yesno"),
      field("medication_detail", "Describe that medication", "text", false, { whenYes: "medication" }),
      field("declare", "I declare that this medical information is true.", "note"),
      field("signature", "Signature", "signature"),
      field("signed_on", "Date", "date"),
    ],
  },
  {
    key: "police",
    title: "Police check consent",
    itemKind: "task",
    fields: [
      field("consent", "I consent to a national police check for this mobilisation.", "note"),
      field("signature", "Signature", "signature"),
      field("signed_on", "Date", "date"),
    ],
  },
  {
    key: "ppe",
    title: "PPE sizes",
    itemKind: "task",
    fields: [
      field("shirt", "Shirt size", "text"),
      field("pants", "Pants size", "text"),
      field("boots", "Boot size", "text"),
      field("gloves", "Glove size", "text"),
      field("helmet", "Helmet size", "text", false),
    ],
  },
  {
    key: "availability",
    title: "Availability",
    itemKind: "task",
    fields: [
      field("start", "Available to start", "date"),
      field("notice", "Notice period", "text"),
      field("roster", "Roster or swing you can work", "text", false),
    ],
  },
  {
    key: "travel",
    title: "Travel",
    itemKind: "task",
    fields: [
      field("airport", "Home airport", "text"),
      field("fly", "I can fly at short notice", "yesno"),
      field("flyer", "Frequent flyer number", "text", false),
      field("notes", "Flight notes", "text", false),
    ],
  },
  {
    key: "site_access",
    title: "Site access",
    itemKind: "task",
    fields: [
      field("induction", "I will complete site induction before I start work", "yesno"),
      field("rules", "I understand the site access rules for this mobilisation", "note"),
      field("front", "Site access card or induction record, front", "file", false),
      field("back", "Back, if it is a separate photo", "file", false),
      field("signature", "Signature", "signature"),
      field("signed_on", "Date", "date"),
    ],
  },
  {
    key: "statutory",
    title: "Statutory declaration",
    itemKind: "task",
    fields: [
      field("declare", "I declare that the information in this mobilisation form is true and complete.", "note"),
      field("signature", "Signature", "signature"),
      field("signed_on", "Date", "date"),
    ],
  },
  {
    key: "consent",
    title: "Privacy and signature",
    itemKind: "task",
    fields: [
      field("privacy", "I agree these answers are stored in Australia for this mobilisation.", "note"),
      field("share", "I agree they can be shared with the hiring company for this mobilisation.", "note"),
      field("signature", "Signature", "signature"),
      field("signed_on", "Date", "date"),
    ],
  },
];

export function defaultSections(): FormSection[] {
  return structuredClone(MASTER);
}

export function parseFields(input: unknown): FormField[] {
  if (!Array.isArray(input)) return [];
  const fields: FormField[] = [];
  for (const entry of input) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const key = String(row.key ?? "");
    const label = String(row.label ?? "").trim();
    const kind = String(row.kind ?? "");
    if (!/^[a-z0-9_]{1,40}$/.test(key) || !label || label.length > 160) continue;
    if (!FIELD_KINDS.includes(kind as FieldKind)) continue;
    const options = Array.isArray(row.options)
      ? row.options.map((value) => String(value).trim()).filter(Boolean).slice(0, 20)
      : undefined;
    const whenYes = typeof row.whenYes === "string" && /^[a-z0-9_]{1,40}$/.test(row.whenYes) ? row.whenYes : undefined;
    fields.push({
      key,
      label,
      kind: kind as FieldKind,
      required: row.required === true,
      ...(options && options.length > 0 ? { options } : {}),
      ...(whenYes ? { whenYes } : {}),
    });
    if (fields.length >= 24) break;
  }
  return fields;
}

export function parseMaster(input: unknown): FormSection[] | null {
  if (!input || typeof input !== "object" || !Array.isArray((input as { sections?: unknown }).sections)) return null;
  const saved = new Map<string, FormSection>();
  for (const entry of (input as { sections: unknown[] }).sections) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const key = String(row.key ?? "");
    const known = MASTER.find((section) => section.key === key);
    if (!known) continue;
    const title = String(row.title ?? "").trim().slice(0, 80) || known.title;
    const fields = parseFields(row.fields);
    saved.set(key, { key, title, itemKind: known.itemKind, fields: fields.length > 0 ? fields : structuredClone(known.fields) });
  }
  if (saved.size === 0) return null;
  return MASTER.map((section) => saved.get(section.key) ?? structuredClone(section));
}
