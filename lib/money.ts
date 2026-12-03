// Türkçe para girişini sayıya çevirir: "1.250,50" → 1250.5, "1250.5" → 1250.5,
// "750" → 750. Boş/geçersiz girişte null.
export function parseMoney(raw: FormDataEntryValue | null | undefined): number | null {
  let s = String(raw ?? "").trim().replace(/\s|₺|TL/gi, "");
  if (!s) return null;

  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma > -1 && lastDot > -1) {
    // İkisi birden varsa sonda olan ondalık ayırıcıdır.
    s = lastComma > lastDot ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (lastComma > -1) {
    s = s.replace(",", ".");
  } else if (lastDot > -1 && /^\d{1,3}(\.\d{3})+$/.test(s)) {
    // "1.250" binlik ayırıcı olarak yazılmış.
    s = s.replace(/\./g, "");
  }

  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100) / 100;
}

const formatter = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export function formatTL(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  return formatter.format(Number(value));
}
