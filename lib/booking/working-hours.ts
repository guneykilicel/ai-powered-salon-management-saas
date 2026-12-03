// booking_settings.working_hours: ISO hafta günü ("1"=Pazartesi … "7"=Pazar)
// → {open, close} ya da null (kapalı).
export type DayHours = { open: string; close: string } | null;
export type WorkingHours = Record<string, DayHours>;

export const WEEKDAYS = [
  { iso: 1, label: "Pazartesi" },
  { iso: 2, label: "Salı" },
  { iso: 3, label: "Çarşamba" },
  { iso: 4, label: "Perşembe" },
  { iso: 5, label: "Cuma" },
  { iso: 6, label: "Cumartesi" },
  { iso: 7, label: "Pazar" },
] as const;

export function parseWorkingHours(raw: unknown): WorkingHours {
  const result: WorkingHours = {};
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  for (const { iso } of WEEKDAYS) {
    const v = obj[String(iso)] as { open?: unknown; close?: unknown } | null | undefined;
    result[iso] =
      v && typeof v.open === "string" && typeof v.close === "string"
        ? { open: v.open, close: v.close }
        : null;
  }
  return result;
}
