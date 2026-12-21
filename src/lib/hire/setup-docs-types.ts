import type { SupervisorPair } from './supervisors';

export type SignatureRecord = {
  kind: 'typed' | 'drawn';
  text: string;
  png: string;
  signedAt: string;
  signedOn: string;
  signedTime: string;
};

export type CreditApplication = {
  legalName: string;
  abnAcn: string;
  tradingName: string;
  businessAddress: string;
  accountsName: string;
  accountsEmail: string;
  accountsPhone: string;
  signatoryName: string;
  signatoryTitle: string;
  tradeReferences: string;
  creditLimit: string;
  signature: SignatureRecord;
};

export type TermsSignature = {
  signatoryName: string;
  position: string;
  signature: SignatureRecord;
};

export type SetupRecord = {
  creditPdfName: string | null;
  creditPdfStored: boolean;
  credit: CreditApplication | null;
  terms: TermsSignature | null;
  supervisors: SupervisorPair | null;
};
