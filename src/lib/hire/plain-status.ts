const STATUS_WORDS: Record<string, string> = {
  team_check: 'our team is checking the ad',
  lodged: 'the vacancy has been lodged',
  searching: 'Cobba is searching',
  shortlist: 'candidates are on the shortlist',
  interview: 'interviews are underway',
  hired: 'the role is hired',
  closed: 'the vacancy is closed',
  pending_approval: 'the account is waiting for approval',
  approved: 'the account is approved',
  awaiting: 'the offer is waiting for approval',
  confirmed: 'confirmed',
  proposed: 'a time has been proposed',
  requested: 'a booking has been requested',
  shortlisted: 'shortlisted',
  not_given: 'not given yet',
  done: 'done',
  sent: 'sent',
};

/** Turn internal status codes into plain English. Never return the raw code. */
export function plainStatus(value: string | null | undefined) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const key = raw.toLowerCase().replace(/\s+/g, '_');
  if (STATUS_WORDS[key]) return STATUS_WORDS[key];
  if (/^[a-z]+(_[a-z0-9]+)+$/.test(key)) return key.replace(/_/g, ' ');
  return raw;
}

export function plainStatusText(text: string) {
  return text.replace(/\b[a-z]+(?:_[a-z0-9]+)+\b/g, (code) => plainStatus(code));
}
