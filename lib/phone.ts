// Türk cep/sabit numaralarını tek biçime (+90XXXXXXXXXX) çevirir — aynı müşteri
// "0532 …", "532…", "+90 532 …" yazılsa da tek kayıt olsun diye. Çark akışı
// (spin_wheel_public) da aynı biçimi kullanıyor.
export function normalizeTrPhone(raw: string | null | undefined): string | null {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("90")) return `+${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `+9${digits}`;
  if (digits.length === 10 && !digits.startsWith("0")) return `+90${digits}`;
  return null;
}

// +905321234567 → 0532 123 45 67
export function formatTrPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const m = /^\+90(\d{3})(\d{3})(\d{2})(\d{2})$/.exec(phone);
  return m ? `0${m[1]} ${m[2]} ${m[3]} ${m[4]}` : phone;
}

// Arama kutusu için: kayıtlı +90XXXXXXXXXX ile eşleşsin diye baştaki 0/90
// atılır. "0532 12" → "53212". Rakam yoksa null.
export function phoneSearchDigits(query: string): string | null {
  let digits = query.replace(/\D/g, "");
  if (digits.startsWith("90") && digits.length > 10) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = digits.slice(1);
  return digits || null;
}

// clients tablosunda ad veya telefona göre arama filtresi (PostgREST or()).
export function clientSearchFilter(query: string): string {
  const name = query.replace(/[%,()*\\]/g, "").trim();
  const digits = phoneSearchDigits(query);
  return digits ? `full_name.ilike.%${name}%,phone.ilike.%${digits}%` : `full_name.ilike.%${name}%`;
}
