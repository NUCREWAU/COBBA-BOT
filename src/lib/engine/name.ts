function slug(value: string) {
  const clean = value
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return clean || "NA";
}

export function packFileName(input: { person: string; client: string; site: string; role: string }) {
  const parts = input.person.trim().split(/\s+/).filter(Boolean);
  const surname = parts.length > 1 ? parts[parts.length - 1] : parts[0] || "Candidate";
  const given = parts.length > 1 ? `_${slug(parts.slice(0, -1).join(" "))}` : "";
  return `${slug(surname).toUpperCase()}${given}_${slug(input.client)}_${slug(input.site)}_${slug(input.role)}_MobePack.zip`;
}

export function packInbox() {
  return (process.env.PACK_NOTIFY_EMAIL || "nate@nucrew.com.au").trim();
}

export const DEFAULT_NAME_PATTERN = "{SURNAME}, {First} - {Document}.pdf";

export function splitPerson(person: string) {
  const parts = person.trim().split(/\s+/).filter(Boolean);
  const surname = (parts.length > 1 ? parts[parts.length - 1] : parts[0] || "Candidate").toUpperCase();
  const first = parts.length > 1 ? parts.slice(0, -1).join(" ") : "";
  return { surname, first };
}

export function applyNamePattern(
  pattern: string,
  input: { person: string; document: string; classCode?: string },
) {
  const { surname, first } = splitPerson(input.person);
  const classCode = (input.classCode ?? "").replace(/[^A-Za-z0-9-]/g, "").slice(0, 8);
  const title = input.document.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "Document";
  const chosen = (pattern || DEFAULT_NAME_PATTERN).slice(0, 180);
  const document = chosen.includes("{Class}") || !classCode || title.toUpperCase().includes(`(${classCode})`) ? title : `${title} (${classCode})`;
  const named = chosen
    .replaceAll("{SURNAME}", surname)
    .replaceAll("{First}", first)
    .replaceAll("{Document}", document)
    .replaceAll("{Class}", classCode)
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\(\s*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+,/g, ",")
    .replace(/\s+\./g, ".")
    .trim();
  const file = named.toLowerCase().endsWith(".pdf") ? named : `${named}.pdf`;
  return file.slice(0, 180);
}

export function documentFileName(person: string, title: string) {
  return applyNamePattern(DEFAULT_NAME_PATTERN, { person, document: title });
}
