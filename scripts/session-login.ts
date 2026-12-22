import { readFileSync } from "node:fs";
import {
  IDLE_MS,
  clockPredatesSignIn,
  nextSessionClock,
  sessionClockExpired,
  sessionShouldEnd,
} from "../src/lib/auth/session-clock";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const now = Date.parse("2026-12-22T05:00:00.000Z");
const staleSeen = now - IDLE_MS - 60_000;
const staleStart = now - 2 * 60 * 60 * 1000;

assert(sessionClockExpired(staleSeen, staleStart, now), "a cookie older than 30 minutes is stale");
assert(
  sessionShouldEnd({ seen: staleSeen, start: staleStart, now, signedInAt: staleStart }),
  "an idle session still ends when the login is older than the idle window",
);

const signedInAt = now - 5_000;
assert(
  clockPredatesSignIn(staleStart, staleSeen, signedInAt, now),
  "a fresh login is newer than the leftover idle clock",
);
assert(
  !sessionShouldEnd({ seen: staleSeen, start: staleStart, now, signedInAt }),
  "a browser holding an expired cb_seen cookie can sign in without the session being ended",
);
const reset = nextSessionClock({ seen: staleSeen, start: staleStart, now, signedInAt });
assert(reset.seen === now && reset.start === now, "a fresh login resets cb_seen and cb_start");
assert(!sessionClockExpired(reset.seen, reset.start, now), "the reset clock is not expired");

const actions = readFileSync("src/lib/auth/actions.ts", "utf8");
for (const name of ["signInStaff", "verifySmsCode", "signUpOwner", "acceptInvite", "updatePassword", "verifyMfa"]) {
  const start = actions.indexOf(`export async function ${name}`);
  const next = actions.indexOf("export async function ", start + 1);
  const body = actions.slice(start, next === -1 ? undefined : next);
  assert(body.includes("stampFreshSession()"), `${name} resets the session clock after a successful sign-in`);
}
assert(actions.includes("export async function signOut") && actions.includes("clearSessionClock()"), "signOut clears the session clock");

const proxy = readFileSync("src/proxy.ts", "utf8");
assert(proxy.includes('path === "/sign-in"'), "proxy clears stale session cookies on /sign-in");
assert(proxy.includes("sessionShouldEnd"), "proxy uses the fresh-login session check");
assert(proxy.includes("clearSessionClock"), "proxy clears session cookies when a session ends");

const callback = readFileSync("src/app/auth/callback/route.ts", "utf8");
assert(callback.includes("writeSessionClock"), "the magic-link callback stamps a fresh session clock");

console.log("session login ok");
