export function referenceInvite(firstName: string, candidateName: string, company?: string) {
  const who = firstName.trim() || "there";
  const candidate = candidateName.trim() || "A candidate";
  const from = company?.replace(/\s+/g, " ").trim();
  const listed = from ? `${candidate} from ${from}` : candidate;
  return `Hi ${who}, ${listed} has listed you down as a referee. Please click this link to complete it at your earliest convenience. Thanks.`;
}

export function referenceSlot(title: string) {
  const match = title.match(/\breference\s*(\d+)\b/i);
  if (!match) return null;
  const slot = Number(match[1]);
  return slot >= 1 && slot <= 20 ? slot : null;
}
