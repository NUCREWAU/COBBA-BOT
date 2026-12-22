export const IDLE_MS = 30 * 60 * 1000;
export const MAX_MS = 12 * 60 * 60 * 1000;
export const SEEN_COOKIE = "cb_seen";
export const START_COOKIE = "cb_start";

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  };
}

export function readClockValue(raw: string | undefined) {
  const value = Number(raw ?? "0");
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function sessionClockExpired(seen: number, start: number, now: number) {
  return (seen > 0 && now - seen > IDLE_MS) || (start > 0 && now - start > MAX_MS);
}

const FRESH_LOGIN_MS = 10 * 60 * 1000;

/** A login that happened after the stored clock belongs to a new session. */
export function clockPredatesSignIn(start: number, seen: number, signedInAt: number, now: number) {
  if (signedInAt <= 0 || now - signedInAt > FRESH_LOGIN_MS) return false;
  const clockAt = Math.max(start, seen);
  return clockAt <= 0 || clockAt + 1000 < signedInAt;
}

export function sessionShouldEnd(input: {
  seen: number;
  start: number;
  now: number;
  signedInAt?: number;
}) {
  if (clockPredatesSignIn(input.start, input.seen, input.signedInAt ?? 0, input.now)) return false;
  return sessionClockExpired(input.seen, input.start, input.now);
}

export function nextSessionClock(input: {
  seen: number;
  start: number;
  now: number;
  signedInAt?: number;
}) {
  if (clockPredatesSignIn(input.start, input.seen, input.signedInAt ?? 0, input.now) || input.start <= 0) {
    return { seen: input.now, start: input.now };
  }
  return { seen: input.now, start: input.start };
}
