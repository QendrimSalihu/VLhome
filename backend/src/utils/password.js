import crypto from "node:crypto";
import { promisify } from "node:util";

/*
  Customer passwords: scrypt (memory-hard, built into Node) with a random 16-byte salt per password.
  Stored as "scrypt$N$r$p$salt$hash" so the cost can be raised later without breaking old hashes.
  The plain password is never stored or logged; nobody (shop staff included) can read it back.
*/
const scrypt = promisify(crypto.scrypt);
const N = 16384;
const R = 8;
const P = 1;
const KEY_LEN = 64;
const MAX_MEM = 64 * 1024 * 1024;

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(String(password), salt, KEY_LEN, { N, r: R, p: P, maxmem: MAX_MEM });
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltB64, hashB64] = parts;
  const expected = Buffer.from(hashB64, "base64");
  if (!expected.length) return false;
  const key = await scrypt(String(password), Buffer.from(saltB64, "base64"), expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: MAX_MEM
  });
  return key.length === expected.length && crypto.timingSafeEqual(key, expected);
}

// Same work as a real check, used when the email does not exist (answers take the same time).
const DUMMY_HASH = hashPassword("vlera-timing-equaliser");
export async function burnPasswordCheck(password) {
  await verifyPassword(password, await DUMMY_HASH);
  return false;
}

/** Random session / reset token (sent to the browser) and its SHA-256 (stored in the database). */
export function newToken() {
  const token = crypto.randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token) {
  return crypto.createHash("sha256").update(String(token || "")).digest("hex");
}
