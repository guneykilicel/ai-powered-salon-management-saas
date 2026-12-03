import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const PIN_REGEX = /^[0-9]{4,6}$/;

export function isValidPin(pin: string): boolean {
  return PIN_REGEX.test(pin);
}

// Saklanan biçim: "scrypt$<salt hex>$<hash hex>". PIN kısa olduğu için düz
// hash yerine tuzlu scrypt — veritabanı sızsa bile tablo üzerinden toplu
// çözülemesin.
export function hashPin(pin: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(pin, salt, 32);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyPin(pin: string, stored: string | null | undefined): boolean {
  if (!stored) return false;
  const [scheme, saltHex, hashHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(pin, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}
