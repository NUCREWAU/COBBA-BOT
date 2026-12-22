import "server-only";

import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import {
  SEEN_COOKIE,
  START_COOKIE,
  sessionCookieOptions,
} from "./session-clock";

export async function stampFreshSession(now = Date.now()) {
  const store = await cookies();
  const options = sessionCookieOptions();
  const stamp = String(now);
  store.set(SEEN_COOKIE, stamp, options);
  store.set(START_COOKIE, stamp, options);
}

export async function clearSessionClock() {
  const store = await cookies();
  const options = { ...sessionCookieOptions(), maxAge: 0 };
  store.set(SEEN_COOKIE, "", options);
  store.set(START_COOKIE, "", options);
}

export function writeSessionClock(response: NextResponse, seen: number, start: number) {
  const options = sessionCookieOptions();
  response.cookies.set(SEEN_COOKIE, String(seen), options);
  response.cookies.set(START_COOKIE, String(start), options);
  return response;
}

export function clearSessionClockCookies(response: NextResponse) {
  const options = { ...sessionCookieOptions(), maxAge: 0 };
  response.cookies.set(SEEN_COOKIE, "", options);
  response.cookies.set(START_COOKIE, "", options);
  return response;
}
