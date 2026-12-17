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
  return (process.env.PACK_NOTIFY_EMAIL || "nate@newcrew.com.au").trim();
}
