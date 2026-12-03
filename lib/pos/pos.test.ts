import { describe, expect, it } from "vitest";
import { validatePayments, visitTotals } from "./totals";
import { clientSearchFilter, formatTrPhone, normalizeTrPhone } from "../phone";
import { addDays, localDay, zonedDateTime, zonedDayRange } from "../time";

describe("visitTotals", () => {
  it("sistem ve çalışan fiyatlarını ayrı toplar, indirimi hesaplar", () => {
    const t = visitTotals([
      { system_price: 450, staff_price: 400 }, // kesim, 50 indirim
      { system_price: "300.00", staff_price: "300" }, // fön
      { system_price: null, staff_price: 150 }, // sistem fiyatı yok
    ]);
    expect(t).toEqual({
      systemTotal: 750,
      staffTotal: 850,
      staffDiscount: 50,
      hasSystemPrice: true,
    });
  });

  it("boş adisyon", () => {
    expect(visitTotals([])).toEqual({ systemTotal: 0, staffTotal: 0, staffDiscount: 0, hasSystemPrice: false });
  });
});

describe("validatePayments", () => {
  it("toplam eşitse geçer (parçalı ödeme dahil)", () => {
    expect(validatePayments(1000, [{ method: "cash", amount: 1000 }])).toBeNull();
    expect(validatePayments(1000, [{ method: "cash", amount: 400 }, { method: "card", amount: 600 }])).toBeNull();
    expect(validatePayments(0, [])).toBeNull();
  });

  it("toplam tutmuyorsa veya yöntem yoksa hata", () => {
    expect(validatePayments(1000, [{ method: "cash", amount: 900 }])).toMatch(/eşit olmalı/);
    expect(validatePayments(1000, [])).toMatch(/yöntemi/);
    expect(validatePayments(-5, [])).toMatch(/geçersiz/);
  });
});

describe("telefon", () => {
  it.each([
    ["0532 123 45 67", "+905321234567"],
    ["532 123 4567", "+905321234567"],
    ["+90 (532) 123-45-67", "+905321234567"],
    ["905321234567", "+905321234567"],
  ])("%s → %s", (input, expected) => {
    expect(normalizeTrPhone(input)).toBe(expected);
  });

  it("geçersiz numara → null", () => {
    expect(normalizeTrPhone("12345")).toBeNull();
    expect(normalizeTrPhone("")).toBeNull();
  });

  it("biçimlendirir", () => {
    expect(formatTrPhone("+905321234567")).toBe("0532 123 45 67");
  });
});

describe("saat dilimi", () => {
  const tz = "Europe/Istanbul";

  it("İstanbul gününün UTC aralığı", () => {
    expect(zonedDayRange("2026-10-05", tz)).toEqual([
      "2026-10-04T21:00:00.000Z",
      "2026-10-05T21:00:00.000Z",
    ]);
  });

  it("yerel saat → UTC", () => {
    expect(zonedDateTime("2026-10-05", "14:30", tz).toISOString()).toBe("2026-10-05T11:30:00.000Z");
  });

  it("UTC gece yarısı öncesi İstanbul'da ertesi gün", () => {
    expect(localDay(new Date("2026-10-05T22:30:00Z"), tz)).toBe("2026-10-06");
  });

  it("DST'li bir saat diliminde de doğru (Berlin, yaz saati sonu)", () => {
    expect(zonedDateTime("2026-10-25", "12:00", "Europe/Berlin").toISOString()).toBe("2026-10-25T11:00:00.000Z");
    expect(zonedDateTime("2026-10-24", "12:00", "Europe/Berlin").toISOString()).toBe("2026-10-24T10:00:00.000Z");
  });

  it("gün ekleme ay/yıl sınırını geçer", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("müşteri arama filtresi", () => {
  it("telefonu kayıtlı biçimle eşleşecek şekilde sadeleştirir", () => {
    expect(clientSearchFilter("0532 12")).toBe("full_name.ilike.%0532 12%,phone.ilike.%53212%");
    expect(clientSearchFilter("Ayşe")).toBe("full_name.ilike.%Ayşe%");
  });

  it("PostgREST'i bozacak karakterleri temizler", () => {
    expect(clientSearchFilter("a,b(c)%")).toBe("full_name.ilike.%abc%");
  });
});
