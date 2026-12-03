import { describe, expect, it } from "vitest";
import {
  dailyRevenue,
  discountReport,
  monthDays,
  monthRange,
  remainingOpenDays,
  revenueStats,
  shiftMonth,
} from "./revenue";

const tz = "Europe/Istanbul";

describe("ay yardımcıları", () => {
  it("ayın günleri ve kaydırma", () => {
    expect(monthDays("2026-02")).toHaveLength(28);
    expect(monthDays("2028-02")).toHaveLength(29);
    expect(monthDays("2026-10").at(-1)).toBe("2026-10-31");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
  });

  it("ay aralığı İstanbul saatine göre", () => {
    expect(monthRange("2026-10", tz)).toEqual(["2026-09-30T21:00:00.000Z", "2026-10-31T21:00:00.000Z"]);
  });
});

describe("dailyRevenue + revenueStats", () => {
  const visits = [
    { paid_at: "2026-10-01T09:00:00Z", paid_total: 500 },
    { paid_at: "2026-10-01T15:00:00Z", paid_total: "250.50" },
    { paid_at: "2026-10-03T08:00:00Z", paid_total: 1200 },
    { paid_at: "2026-10-31T22:30:00Z", paid_total: 999 }, // İstanbul'da 1 Kasım → dahil değil
    { paid_at: "2026-09-30T21:30:00Z", paid_total: 100 }, // İstanbul'da 1 Ekim 00:30 → dahil
  ];

  it("günlük toplamlar salon saat dilimine göre", () => {
    const daily = dailyRevenue(visits, "2026-10", tz);
    expect(daily).toHaveLength(31);
    expect(daily[0]).toEqual({ day: "2026-10-01", total: 850.5 });
    expect(daily[1].total).toBe(0);
    expect(daily[2].total).toBe(1200);
    expect(daily[30].total).toBe(0);
  });

  it("min/ortalama sadece gelirli günlerden", () => {
    const stats = revenueStats(dailyRevenue(visits, "2026-10", tz));
    expect(stats.total).toBe(2050.5);
    expect(stats.activeDays).toBe(2);
    expect(stats.avg).toBe(1025.25);
    expect(stats.min).toEqual({ day: "2026-10-01", total: 850.5 });
    expect(stats.max).toEqual({ day: "2026-10-03", total: 1200 });
  });

  it("gelirsiz ay", () => {
    expect(revenueStats(dailyRevenue([], "2026-10", tz))).toEqual({ total: 0, activeDays: 0, avg: 0, min: null, max: null });
  });
});

describe("remainingOpenDays", () => {
  const hours = { 1: { open: "09:00", close: "20:00" }, 2: { open: "09:00", close: "20:00" }, 3: { open: "09:00", close: "20:00" }, 4: { open: "09:00", close: "20:00" }, 5: { open: "09:00", close: "20:00" }, 6: { open: "09:00", close: "20:00" }, 7: null };

  it("bugünden sonraki açık günler, Pazar ve kapalı günler hariç", () => {
    // 2026-10-26 Pzt → kalan: 27,28,29,30,31 (Sal–Cmt) = 5; 29 kapalı → 4
    expect(remainingOpenDays("2026-10", "2026-10-26", hours, [])).toBe(5);
    expect(remainingOpenDays("2026-10", "2026-10-26", hours, ["2026-10-29"])).toBe(4);
    expect(remainingOpenDays("2026-10", "2026-10-31", hours, [])).toBe(0);
  });
});

describe("discountReport", () => {
  it("sistem / çalışan / kasa indirimlerini ayırır", () => {
    const { rows, totals } = discountReport([
      {
        id: "v1",
        paid_at: "2026-10-05T10:00:00Z",
        paid_total: 600,
        client_name: "Ayşe",
        items: [
          { service_name: "Kesim", employee_name: "Elif", system_price: 450, staff_price: 400 },
          { service_name: "Fön", employee_name: "Elif", system_price: null, staff_price: 250 },
        ],
      },
      {
        id: "v2",
        paid_at: "2026-10-06T10:00:00Z",
        paid_total: 300,
        client_name: "Zeynep",
        items: [{ service_name: "Fön", employee_name: null, system_price: 300, staff_price: 300 }],
      },
    ]);

    expect(rows[0]).toMatchObject({ listTotal: 700, staffTotal: 650, paid: 600, staffDiscount: 50, kasaDiscount: 50, totalDiscount: 100 });
    expect(rows[1]).toMatchObject({ listTotal: 300, staffTotal: 300, paid: 300, totalDiscount: 0 });
    expect(totals).toEqual({
      listTotal: 1000,
      staffTotal: 950,
      paid: 900,
      staffDiscount: 50,
      kasaDiscount: 50,
      totalDiscount: 100,
      discountedVisits: 1,
    });
  });
});
