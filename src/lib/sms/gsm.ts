export const SMS_LIMIT = 160;

const GSM_ASCII = new Set(
  "\n\r &$\"'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz!#%".split(""),
);

const REPLACEMENTS: Record<string, string> = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201A": "'",
  "\u201C": '"',
  "\u201D": '"',
  "\u201E": '"',
  "\u2013": "-",
  "\u2014": "-",
  "\u2212": "-",
  "\u2026": "...",
  "\u00A0": " ",
  "\u2022": "-",
  "`": "'",
  "[": "(",
  "]": ")",
  "{": "(",
  "}": ")",
  "\\": "/",
  "|": "/",
  "^": "",
  "~": "-",
};

export function gsm7Ascii(value: string) {
  let out = "";
  for (const char of value.normalize("NFKD")) {
    const mapped = REPLACEMENTS[char] ?? char;
    for (const piece of mapped) {
      if (piece === "\n" || piece === "\r" || piece === "\t") {
        out += " ";
        continue;
      }
      if (GSM_ASCII.has(piece)) out += piece;
    }
  }
  return out.replace(/ +/g, " ").trim();
}

export function trailingUrl(message: string) {
  const match = message.match(/https?:\/\/\S+$/i);
  return match?.[0] ?? "";
}

export function fitSms(message: string, limit = SMS_LIMIT) {
  const clean = gsm7Ascii(message);
  const url = trailingUrl(clean);
  if (url.length > limit) return "";
  if (clean.length <= limit) return clean;
  if (!url) return clean.slice(0, limit).trimEnd();
  const prefix = clean.slice(0, clean.length - url.length).trimEnd();
  const room = limit - url.length - (prefix ? 1 : 0);
  const head = prefix.slice(0, Math.max(0, room)).trimEnd();
  return head ? `${head} ${url}` : url;
}

export function prepareSms(message: string) {
  const fitted = fitSms(message);
  if (!fitted || fitted.length > SMS_LIMIT) return "";
  const url = trailingUrl(gsm7Ascii(message));
  if (url && (url.length > SMS_LIMIT || !fitted.endsWith(url))) return "";
  return fitted;
}

export function shortenField(value: string, minimum = 0) {
  if (value.length <= minimum) return value;
  const cut = value.slice(0, -1).trimEnd();
  const boundary = cut.lastIndexOf(" ");
  if (boundary >= minimum) return cut.slice(0, boundary).trimEnd();
  return cut.length >= minimum ? cut : value.slice(0, minimum);
}

export function shrinkSms(render: () => string, shrink: () => boolean) {
  let text = render();
  while (text.length > SMS_LIMIT && shrink()) text = render();
  return fitSms(text);
}
