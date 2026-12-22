export const PAY_PACK_KINDS = ['letter', 'contract', 'whs', 'atd'] as const;

export type PayPackKind = (typeof PAY_PACK_KINDS)[number];

export const PAYROLL_DOC_KINDS = ['letter', 'contract', 'whs', 'atd'] as const;

export type PayrollDocKind = (typeof PAYROLL_DOC_KINDS)[number];

export const LEGACY_PAYROLL_DOC_KINDS = ['tfn', 'superChoice', 'bank', 'fairwork'] as const;

export type EsignKind = PayPackKind | (typeof LEGACY_PAYROLL_DOC_KINDS)[number];

export const PAYROLL_DOC_LABELS: Record<PayrollDocKind, string> = {
  letter: 'Letter of offer',
  contract: 'Employment contract',
  whs: 'WHS induction',
  atd: 'Authority to deduct form',
};

export const PAYROLL_PULL_FIELDS = [
  { id: 'candidate_name', label: 'Candidate name' },
  { id: 'role', label: 'Role' },
  { id: 'site', label: 'Site' },
  { id: 'pay_rate', label: 'Pay rate' },
  { id: 'state', label: 'State' },
  { id: 'start_date', label: 'Start date' },
  { id: 'award', label: 'Award' },
  { id: 'signature', label: 'Signature' },
  { id: 'date', label: 'Date' },
] as const;

export function isEsignKind(value: string): value is EsignKind {
  return (PAY_PACK_KINDS as readonly string[]).includes(value) || (LEGACY_PAYROLL_DOC_KINDS as readonly string[]).includes(value);
}

export const PAY_PACK_LABELS: Record<PayPackKind, string> = {
  letter: 'Letter of offer',
  contract: 'Employment contract',
  whs: 'WHS induction',
  atd: 'Authority to deduct form',
};

export function isPayPackKind(value: string): value is PayPackKind {
  return (PAY_PACK_KINDS as readonly string[]).includes(value);
}

export type PayMasterMeta = {
  fileName: string;
  mode: 'esign' | 'wet-ink';
  fields: { id: string; label: string; kind: string; enabled: boolean; detected?: boolean }[];
  savedAt: string;
  contentType: string;
  active?: boolean;
};

export type PayPackSend = {
  token: string;
  status: 'sent' | 'signed';
  sentAt: string;
  signedAt: string | null;
  to: string;
};

export type PaySignRecord = {
  token: string;
  customerId: string;
  workerId: string;
  kind: EsignKind;
  title: string;
  candidateName: string;
  candidateEmail: string;
  companyName: string;
  companyAbn: string;
  role: string;
  site: string;
  startDate: string;
  rate: string;
  roster: string;
  award?: string;
  classification?: string;
  mobile?: string;
  firstName?: string;
  lastName?: string;
  status: 'sent' | 'signed';
  sentAt: string;
  signedAt: string | null;
  signatureName: string | null;
};
