import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

// No 0/o/1/l/i so a slug read aloud or retyped from a screenshot survives.
const SLUG_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";

export function generateSlug(length = 8): string {
  // Rejection sampling keeps every character equally likely.
  const max = 256 - (256 % SLUG_ALPHABET.length);
  let out = "";
  while (out.length < length) {
    for (const byte of randomBytes(length * 2)) {
      if (byte < max) out += SLUG_ALPHABET[byte % SLUG_ALPHABET.length];
      if (out.length === length) break;
    }
  }
  return out;
}

/** Secret handed to the browser (admin link, participant identity). */
export function generateToken(): string {
  return randomBytes(24).toString("base64url");
}

/** Only hashes are stored, so a database leak doesn't hand out edit rights. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function tokenMatches(token: string, hash: string): boolean {
  const a = Buffer.from(hashToken(token), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
