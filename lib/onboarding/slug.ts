// Kayıt sihirbazında hem client (otomatik slug türetme) hem server action
// (submit öncesi hızlı doğrulama) tarafından paylaşılan saf yardımcılar.
// Nihai kontrol her zaman create_salon_self_service RPC'sinde yapılır.

export const SLUG_REGEX = /^[a-z0-9]([a-z0-9-]{1,61}[a-z0-9])?$/;

export const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "auth",
  "www",
  "panel",
  "kaydol",
  "salon-olustur",
  "app",
  "static",
  "assets",
  "giris",
  "kayit",
  "hesabim",
  "mail",
  "ftp",
]);

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 63);
}

export function validateSlug(slug: string): string | null {
  if (!SLUG_REGEX.test(slug)) {
    return "Adres sadece küçük harf, rakam ve tire içerebilir, tire ile başlayıp bitemez.";
  }
  if (RESERVED_SLUGS.has(slug)) {
    return "Bu adres sistem tarafından kullanılıyor, başka bir tane seçin.";
  }
  return null;
}
