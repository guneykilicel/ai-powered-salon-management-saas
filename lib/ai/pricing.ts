// Tahmini AI maliyeti (USD) — pilotta maliyet platformda olduğu için admin
// panelinde gösterilir. Claude Sonnet 5.5 fiyatları ($/1M token); model
// AI_MODEL ile değiştirilirse burası da güncellenmeli.
const PRICE_PER_MTOK = {
  input: 2,
  output: 10,
  cacheRead: 0.1,
  // 5 dakikalık önbelleğe yazma = girdi fiyatının 1,25 katı
  cacheWrite: 2.5,
};

export type UsageRow = {
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
};

export function estimateCostUsd(u: UsageRow): number {
  const cost =
    (u.input_tokens * PRICE_PER_MTOK.input +
      u.output_tokens * PRICE_PER_MTOK.output +
      u.cache_read_tokens * PRICE_PER_MTOK.cacheRead +
      u.cache_write_tokens * PRICE_PER_MTOK.cacheWrite) /
    1_000_000;
  return Math.round(cost * 10000) / 10000;
}

// Kota hesabıyla aynı tanım (app/api/panel/ai-chat/route.ts)
export const quotaTokens = (u: UsageRow) => u.input_tokens + u.output_tokens + u.cache_write_tokens;

export const formatUsd = (v: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: v < 1 ? 3 : 2 }).format(v);
