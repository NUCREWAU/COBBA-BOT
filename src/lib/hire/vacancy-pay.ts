export type CasualRate = 'casual-flat' | 'penalty';

export function siteSuggestion(site: { name: string; address?: string | null }) {
  const address = site.address?.trim();
  return address ? `${site.name} — ${address}` : site.name;
}

export function parseMoney(value: string | undefined) {
  const cleaned = String(value ?? '').replace(/[^0-9.]/g, '');
  if (!cleaned) return null;
  const amount = Number(cleaned);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

function aud(amount: number) {
  const digits = Number.isInteger(amount) ? 0 : 2;
  return `$${amount.toLocaleString('en-AU', { minimumFractionDigits: digits, maximumFractionDigits: 2 })}`;
}

export function casualPayText(rate: CasualRate, hourly: number) {
  const label = rate === 'penalty' ? 'Penalty Rates' : 'Casual Flat Rate';
  return `Casual · ${label} · ${aud(hourly)} / hr`;
}

export function permanentPayText(from: number, to?: number | null) {
  const range = to && to !== from ? `${aud(from)} to ${aud(to)}` : aud(from);
  return `Permanent · Annual salary · ${range} / year + Super`;
}

export function vacancyPayLine(vacancy: { work_type?: string | null; pay_text: string }) {
  if (vacancy.pay_text.startsWith('Casual ·') || vacancy.pay_text.startsWith('Permanent ·')) return vacancy.pay_text;
  if (vacancy.work_type === 'casual') return `Casual · ${vacancy.pay_text}`;
  if (vacancy.work_type === 'permanent') return `Permanent · Annual salary · ${vacancy.pay_text}`;
  return vacancy.pay_text;
}

export function vacancyWorkplace(vacancy: { workplace_text?: string | null; sites?: { name: string; address?: string | null } | null }) {
  const saved = vacancy.workplace_text?.trim();
  if (saved) return saved.replace(/\s+[—–-]\s+/g, ', ');
  if (vacancy.sites?.name) {
    const address = vacancy.sites.address?.trim();
    return address ? `${vacancy.sites.name}, ${address}` : vacancy.sites.name;
  }
  return 'Workplace to be confirmed';
}

export function vacancyRowSummary(vacancy: { workplace_text?: string | null; sites?: { name: string; address?: string | null } | null; work_type?: string | null; pay_text: string }) {
  const pay = vacancyPayLine(vacancy)
    .replace(/Penalty Rates/g, 'Penalty rates')
    .replace(/Casual Flat Rate/g, 'Casual flat rate')
    .replace(/Annual salary · /g, '')
    .replace(/\s+\/\s+hr/g, '/hr')
    .replace(/\s+\/\s+year \+ Super/g, '/year + Super')
    .replace(/\$(\d[\d,]*) to \$(\d[\d,]*)\/year \+ Super/g, '$$$1–$$$2/year + Super');
  return `${vacancyWorkplace(vacancy).replace(/\s+\(saved\)/g, '')} · ${pay}`;
}

export function payFromVacancyForm(input: {
  workType: 'permanent' | 'casual';
  casualRate?: string;
  hourlyRate?: string;
  salaryFrom?: string;
  salaryTo?: string;
}): { payText: string; salaryType: 'PerHour' | 'PerYear'; hourly: number | null } | { error: string } {
  if (input.workType === 'casual') {
    if (input.casualRate !== 'casual-flat' && input.casualRate !== 'penalty') return { error: 'Choose Casual Flat Rate or Penalty Rates' };
    const hourly = parseMoney(input.hourlyRate);
    if (hourly == null) return { error: 'Add the hourly rate in $ / hr' };
    return { payText: casualPayText(input.casualRate, hourly), salaryType: 'PerHour', hourly };
  }
  const from = parseMoney(input.salaryFrom);
  if (from == null) return { error: 'Add the annual salary in $ / year + Super' };
  const to = input.salaryTo?.trim() ? parseMoney(input.salaryTo) : null;
  if (input.salaryTo?.trim() && to == null) return { error: 'Add the top of the salary range in $ / year + Super' };
  if (to != null && to < from) return { error: 'The salary range needs the lower figure first' };
  return { payText: permanentPayText(from, to), salaryType: 'PerYear', hourly: null };
}

export function vacancyPayDefaults(payText: string, workType?: string | null) {
  const amounts = [...payText.matchAll(/(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)/g)].map((match) => match[1].replace(/,/g, ''));
  const casual = workType === 'casual' || payText.startsWith('Casual');
  return {
    casualRate: /penalty/i.test(payText) ? 'penalty' as const : 'casual-flat' as const,
    hourlyRate: casual ? (amounts[0] ?? '') : '',
    salaryFrom: casual ? '' : (amounts[0] ?? ''),
    salaryTo: casual ? '' : (amounts[1] ?? ''),
  };
}
