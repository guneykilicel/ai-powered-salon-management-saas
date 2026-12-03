// Salonun saat diliminde tarih hesapları. Sunucu UTC'de çalışıyor; "bugün",
// "bu ay" gibi sınırlar salonun yerel saatine göre çizilmeli.

// Verilen anda tz'nin UTC'ye göre farkı (dakika). İstanbul için +180.
export function tzOffsetMinutes(at: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - Math.floor(at.getTime() / 1000) * 1000) / 60000);
}

// "2026-10-05" (yerel gün) → bu günün tz'deki başlangıcı (UTC Date).
export function zonedDayStart(day: string, timeZone: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const guess = new Date(Date.UTC(y, m - 1, d));
  // İki geçiş: DST sınırına yakın günlerde ofset gün içinde değişebilir.
  let ts = guess.getTime() - tzOffsetMinutes(guess, timeZone) * 60000;
  ts = guess.getTime() - tzOffsetMinutes(new Date(ts), timeZone) * 60000;
  return new Date(ts);
}

// Yerel "YYYY-MM-DD HH:MM" → UTC Date.
export function zonedDateTime(day: string, time: string, timeZone: string): Date {
  const start = zonedDayStart(day, timeZone);
  const [h, min] = time.split(":").map(Number);
  const naive = new Date(start.getTime() + (h * 60 + min) * 60000);
  const drift = tzOffsetMinutes(start, timeZone) - tzOffsetMinutes(naive, timeZone);
  return new Date(naive.getTime() + drift * 60000);
}

// Bir anın tz'deki yerel günü: "YYYY-MM-DD".
export function localDay(at: Date, timeZone: string): string {
  return at.toLocaleDateString("en-CA", { timeZone });
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

// Yerel günün [başlangıç, ertesi gün başlangıcı) aralığı (ISO).
export function zonedDayRange(day: string, timeZone: string): [string, string] {
  return [
    zonedDayStart(day, timeZone).toISOString(),
    zonedDayStart(addDays(day, 1), timeZone).toISOString(),
  ];
}

export function formatTime(iso: string, timeZone: string): string {
  return new Date(iso).toLocaleTimeString("tr-TR", { timeZone, hour: "2-digit", minute: "2-digit" });
}
