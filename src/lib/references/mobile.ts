export const REFEREE_SMS_WINDOW_MS = 10 * 60 * 1000;

export function normaliseMobile(value: string) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("61") && digits.length === 11) return `0${digits.slice(2)}`;
  if (digits.startsWith("0")) return digits;
  if (digits.length === 9 && digits.startsWith("4")) return `0${digits}`;
  return digits;
}

export function claimRefereeSms(seen: Set<string>, mobile: string) {
  const key = normaliseMobile(mobile);
  if (!key) return false;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
}

export function mobileTextedRecently(
  rows: { mobile: string; sentAt: string | null; nudgedAt: string | null }[],
  mobile: string,
  nowMs: number,
  windowMs = REFEREE_SMS_WINDOW_MS,
) {
  const key = normaliseMobile(mobile);
  if (!key) return false;
  return rows.some((row) => {
    if (normaliseMobile(row.mobile) !== key) return false;
    const stamp = row.nudgedAt || row.sentAt;
    if (!stamp) return false;
    return nowMs - new Date(stamp).getTime() < windowMs;
  });
}
