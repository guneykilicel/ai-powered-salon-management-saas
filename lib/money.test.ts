import { describe, expect, it } from "vitest";
import { parseMoney } from "./money";

describe("parseMoney", () => {
  it.each([
    ["750", 750],
    ["1.250", 1250],
    ["1.250,50", 1250.5],
    ["1250,5", 1250.5],
    ["1250.5", 1250.5],
    ["1,250.50", 1250.5],
    [" 300 TL ", 300],
    ["₺99,99", 99.99],
  ])("%s → %s", (input, expected) => {
    expect(parseMoney(input)).toBe(expected);
  });

  it.each(["", "abc", "-5", null, undefined])("%s → null", (input) => {
    expect(parseMoney(input as string)).toBeNull();
  });
});
