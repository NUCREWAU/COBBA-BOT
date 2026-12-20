import { randomBytes } from "node:crypto";

/** Unambiguous URL-safe alphabet. 54 symbols, 8 characters, about 46 bits. */
export const SHORT_CODE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ";
export const SHORT_CODE_LENGTH = 8;

export function shortCode(length = SHORT_CODE_LENGTH) {
  const alphabet = SHORT_CODE_ALPHABET;
  const limit = 256 - (256 % alphabet.length);
  let out = "";
  while (out.length < length) {
    const bytes = randomBytes(length);
    for (const byte of bytes) {
      if (byte >= limit) continue;
      out += alphabet[byte % alphabet.length];
      if (out.length === length) break;
    }
  }
  return out;
}

export function linkTokenOk(token: string) {
  return token.length >= 6 && token.length <= 80 && /^[A-Za-z0-9_-]+$/.test(token);
}
