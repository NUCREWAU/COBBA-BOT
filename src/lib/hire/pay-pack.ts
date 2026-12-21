export const PAY_PACK_KINDS = ['letter', 'contract', 'whs', 'atd'] as const;

export type PayPackKind = (typeof PAY_PACK_KINDS)[number];

export const PAY_PACK_LABELS: Record<PayPackKind, string> = {
  letter: 'Letter of Offer',
  contract: 'Employment Contract',
  whs: 'WHS Induction',
  atd: 'Authority to Deduct Form',
};

export function isPayPackKind(value: string): value is PayPackKind {
  return (PAY_PACK_KINDS as readonly string[]).includes(value);
}

export type PayMasterMeta = {
  fileName: string;
  mode: 'esign' | 'wet-ink';
  fields: { id: string; label: string; kind: string; enabled: boolean }[];
  savedAt: string;
  contentType: string;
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
  kind: PayPackKind;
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
  status: 'sent' | 'signed';
  sentAt: string;
  signedAt: string | null;
  signatureName: string | null;
};
