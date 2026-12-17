export const SIGN_CATEGORIES = ["Employment Contract", "Letter of Offer", "Site Form", "Declaration", "Other"] as const;

export type SignCategory = (typeof SIGN_CATEGORIES)[number];

export const SIGN_KINDS = ["signature", "initials", "name", "date", "text", "checkbox"] as const;

export type SignKind = (typeof SIGN_KINDS)[number];

export const SIGN_MAPS = ["", "full_name", "email", "mobile", "dob", "address", "role", "site", "client", "start_date", "today"] as const;

export type SignMap = (typeof SIGN_MAPS)[number];

export type SignField = {
  id: string;
  kind: SignKind;
  label: string;
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
  required: boolean;
  map: SignMap;
};

export type SignPage = { width: number; height: number };

export const CONSENT_TEXT =
  "I consent to sign this document electronically under the Electronic Transactions Act 1999 (Cth). My signature is stored in Sydney, Australia.";

export function stageForCategory(category: string) {
  if (category === "Employment Contract" || category === "Letter of Offer") return 1;
  return 2;
}

export function parseSignFields(input: unknown): SignField[] {
  if (!Array.isArray(input)) return [];
  const fields: SignField[] = [];
  for (const entry of input) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const kind = SIGN_KINDS.find((item) => item === row.kind);
    if (!kind || typeof row.id !== "string" || typeof row.label !== "string") continue;
    const page = Number(row.page);
    const x = Number(row.x);
    const y = Number(row.y);
    const w = Number(row.w);
    const h = Number(row.h);
    if (![page, x, y, w, h].every((value) => Number.isFinite(value))) continue;
    const map = SIGN_MAPS.find((item) => item === row.map) ?? "";
    fields.push({
      id: row.id.slice(0, 40),
      kind,
      label: row.label.replace(/\s+/g, " ").trim().slice(0, 80) || kind,
      page: Math.max(0, Math.min(29, Math.floor(page))),
      x: Math.max(0, x),
      y: Math.max(0, y),
      w: Math.max(8, Math.min(500, w)),
      h: Math.max(8, Math.min(160, h)),
      required: row.required === true,
      map,
    });
  }
  return fields.slice(0, 80);
}

export function parseSignPages(input: unknown): SignPage[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((entry) => {
      const row = entry as { width?: unknown; height?: unknown };
      return { width: Number(row?.width) || 0, height: Number(row?.height) || 0 };
    })
    .filter((page) => page.width > 0 && page.height > 0)
    .slice(0, 30);
}
