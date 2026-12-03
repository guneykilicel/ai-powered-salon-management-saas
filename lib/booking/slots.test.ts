import { describe, expect, it } from "vitest";
import { computeSlots, isoWeekday } from "./slots";

const tz = "Europe/Istanbul";
const day = "2026-10-07"; // Çarşamba
const at = (hhmm: string) => new Date(`${day}T${hhmm}:00+03:00`);
const base = {
  day,
  timeZone: tz,
  hours: { open: "09:00", close: "12:00" },
  slotMinutes: 30,
  durationMin: 60,
  employeeIds: ["a", "b"],
  busy: [],
  notBefore: new Date("2026-01-01T00:00:00Z"),
};

describe("isoWeekday", () => {
  it("Pazartesi=1, Pazar=7", () => {
    expect(isoWeekday("2026-10-05")).toBe(1);
    expect(isoWeekday("2026-10-11")).toBe(7);
  });
});

describe("computeSlots", () => {
  it("işlem süresi kapanıştan önce bitecek şekilde saatleri üretir", () => {
    const slots = computeSlots(base);
    expect(slots.map((s) => s.time)).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00"]);
    expect(slots[0].start.toISOString()).toBe("2026-10-07T06:00:00.000Z");
    expect(slots[0].employeeIds).toEqual(["a", "b"]);
  });

  it("çakışan randevusu olan çalışanı o saatlerden çıkarır", () => {
    const slots = computeSlots({
      ...base,
      busy: [{ employeeId: "a", start: at("10:00"), end: at("10:30") }],
    });
    const byTime = Object.fromEntries(slots.map((s) => [s.time, s.employeeIds]));
    expect(byTime["09:00"]).toEqual(["a", "b"]); // 09:00-10:00 bitişik, çakışmaz
    expect(byTime["09:30"]).toEqual(["b"]);
    expect(byTime["10:00"]).toEqual(["b"]);
    expect(byTime["10:30"]).toEqual(["a", "b"]);
  });

  it("hiç boş çalışan yoksa o saat dönmez", () => {
    const slots = computeSlots({
      ...base,
      employeeIds: ["a"],
      busy: [{ employeeId: "a", start: at("09:00"), end: at("11:00") }],
    });
    expect(slots.map((s) => s.time)).toEqual(["11:00"]);
  });

  it("kapalı gün, çalışansız veya geçmiş saatler", () => {
    expect(computeSlots({ ...base, hours: null })).toEqual([]);
    expect(computeSlots({ ...base, employeeIds: [] })).toEqual([]);
    expect(computeSlots({ ...base, notBefore: at("10:15") }).map((s) => s.time)).toEqual(["10:30", "11:00"]);
  });
});
