import { createHmac, timingSafeEqual } from "node:crypto";

// Tablet modu / kilit açma cookie'leri httpOnly ama yine de içerikleri
// elle değiştirilebilir — HMAC imzası olmadan "tablet modu kapalı" ya da
// "kilit açık" taklit edilebilirdi. Ayrı bir env değişkeni gerektirmemek için
// anahtar sunucudaki Supabase secret key'inden türetiliyor.
function getKey(secret = process.env.SUPABASE_SECRET_KEY): Buffer {
  if (!secret) throw new Error("SUPABASE_SECRET_KEY tanımlı değil");
  return createHmac("sha256", "kuafor-panel-cookie").update(secret).digest();
}

export function signValue(value: string, secret?: string): string {
  const sig = createHmac("sha256", getKey(secret)).update(value).digest("base64url");
  return `${value}.${sig}`;
}

export function verifySignedValue(signed: string | undefined, secret?: string): string | null {
  if (!signed) return null;
  const dot = signed.lastIndexOf(".");
  if (dot <= 0) return null;
  const value = signed.slice(0, dot);
  const expected = Buffer.from(signValue(value, secret).slice(dot + 1));
  const actual = Buffer.from(signed.slice(dot + 1));
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  return value;
}
