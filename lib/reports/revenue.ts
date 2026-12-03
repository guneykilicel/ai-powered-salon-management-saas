import { localDay, zonedDayStart } from "@/lib/time";
import { isoWeekday } from "@/lib/booking/slots";
import type { WorkingHours } from "@/lib/booking/working-hours";

const round2 = (n: number) => Math.round(n * 100) / 100;

// "2026-10" → ["2026-10-01", …, "2026-10-31"]
export function monthDays(month: string): string[] {
  const [y, m] = month.split("-").map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

export function isValidMonth(month: string | undefined): month is string {
  return Boolean(month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month));
}

// Ayın salon saat dilimindeki [başlangıç, sonraki ay başlangıcı) aralığı.
export function monthRange(month: string, timeZone: string): [string, string] {
  return [
    zonedDayStart(`${month}-01`, timeZone).toISOString(),
    zonedDayStart(`${shiftMonth(month, 1)}-01`, timeZone).toISOString(),
  ];
}

export function monthLabel(month: string): string {
  return new Date(`${month}-15T12:00:00Z`).toLocaleDateString("tr-TR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export type PaidVisit = { paid_at: string; paid_total: number | string };

export function dailyRevenue(visits: PaidVisit[], month: string, timeZone: string) {
  const totals = new Map(monthDays(month).map((d) => [d, 0]));
  for (const v of visits) {
    const day = localDay(new Date(v.paid_at), timeZone);
    if (totals.has(day)) totals.set(day, totals.get(day)! + Number(v.paid_total));
  }
  return [...totals].map(([day, total]) => ({ day, total: round2(total) }));
}

// Min ve ortalama yalnızca gelir olan günler üzerinden — kapalı günler ve
// ayın henüz gelmemiş günleri ortalamayı aşağı çekmesin.
export function revenueStats(daily: { day: string; total: number }[]) {
  const active = daily.filter((d) => d.total > 0);
  const total = round2(daily.reduce((s, d) => s + d.total, 0));
  if (!active.length) {
    return { total, activeDays: 0, avg: 0, min: null, max: null };
  }
  const min = active.reduce((a, b) => (b.total < a.total ? b : a));
  const max = active.reduce((a, b) => (b.total > a.total ? b : a));
  return { total, activeDays: active.length, avg: round2(total / active.length), min, max };
}

// Bugünden (hariç) ay sonuna kadar salonun açık olduğu gün sayısı.
export function remainingOpenDays(
  month: string,
  today: string,
  hours: WorkingHours,
  closedDates: string[],
): number {
  const closed = new Set(closedDates);
  return monthDays(month).filter(
    (d) => d > today && hours[isoWeekday(d)] !== null && !closed.has(d),
  ).length;
}

export type ReportItem = { system_price: number | string | null; staff_price: number | string };
export type ReportVisit = {
  id: string;
  paid_at: string;
  paid_total: number | string;
  client_name: string;
  items: (ReportItem & { service_name: string; employee_name: string | null })[];
};

// İndirim raporu. Her adisyon için:
// - listTotal: sistem fiyatı olan kalemde sistem fiyatı, olmayanda çalışan fiyatı
// - staffTotal: çalışanın girdiği fiyatlar
// - paid: kasada alınan
// - staffDiscount = listTotal − staffTotal (sistem fiyatına göre çalışan indirimi)
// - kasaDiscount  = staffTotal − paid
// - totalDiscount = listTotal − paid  (= ikisinin toplamı)
export function discountReport(visits: ReportVisit[]) {
  const rows = visits.map((v) => {
    const listTotal = round2(
      v.items.reduce((s, i) => s + Number(i.system_price ?? i.staff_price), 0),
    );
    const staffTotal = round2(v.items.reduce((s, i) => s + Number(i.staff_price), 0));
    const paid = round2(Number(v.paid_total));
    return {
      ...v,
      listTotal,
      staffTotal,
      paid,
      staffDiscount: round2(listTotal - staffTotal),
      kasaDiscount: round2(staffTotal - paid),
      totalDiscount: round2(listTotal - paid),
    };
  });

  const sum = (key: "listTotal" | "staffTotal" | "paid" | "staffDiscount" | "kasaDiscount" | "totalDiscount") =>
    round2(rows.reduce((s, r) => s + r[key], 0));

  return {
    rows,
    totals: {
      listTotal: sum("listTotal"),
      staffTotal: sum("staffTotal"),
      paid: sum("paid"),
      staffDiscount: sum("staffDiscount"),
      kasaDiscount: sum("kasaDiscount"),
      totalDiscount: sum("totalDiscount"),
      discountedVisits: rows.filter((r) => r.totalDiscount > 0).length,
    },
  };
}

