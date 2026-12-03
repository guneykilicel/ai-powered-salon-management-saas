import { describe, expect, it } from "vitest";
import { estimateCostUsd, quotaTokens } from "./pricing";

describe("estimateCostUsd", () => {
  it("3.8'deki gerçek ölçümle aynı mertebede (≈1,2 cent)", () => {
    // Faz 3.8: 4 girdi, 1065 çıktı, 5500 önbellek okuma, 1024 önbellek yazma
    const u = { input_tokens: 4, output_tokens: 1065, cache_read_tokens: 5500, cache_write_tokens: 1024 };
    expect(estimateCostUsd(u)).toBeCloseTo(0.0142, 3);
  });

  it("kota önbellekten okumayı saymaz", () => {
    expect(quotaTokens({ input_tokens: 10, output_tokens: 20, cache_read_tokens: 1000, cache_write_tokens: 5 })).toBe(35);
  });
});
