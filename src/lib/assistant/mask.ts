const TFN = /\b\d{3}\s?\d{3}\s?\d{2,3}\b/g;
const PASSPORT = /\b[A-Z]{1,2}\d{6,9}\b/g;
const DOB = /\b(?:0?[1-9]|[12]\d|3[01])[\/\-.](?:0?[1-9]|1[0-2])[\/\-.](?:19|20)\d{2}\b/g;
const BSB = /\b\d{3}-?\d{3}\b/g;
const ACCOUNT = /\b(?:account|acct)\s*(?:number|no\.?)?\s*[:#]?\s*\d{5,12}\b/gi;
const PASSWORD = /\b(?:password|passwd|pwd)\s*[:=]\s*\S+/gi;

export function maskSensitive(value: string) {
  return value
    .replace(PASSWORD, "password: [masked]")
    .replace(ACCOUNT, "account [masked]")
    .replace(DOB, "[date of birth masked]")
    .replace(PASSPORT, "[passport masked]")
    .replace(TFN, "[TFN masked]")
    .replace(BSB, "[bank detail masked]");
}

export function mentionsSensitive(value: string) {
  return maskSensitive(value) !== value;
}
