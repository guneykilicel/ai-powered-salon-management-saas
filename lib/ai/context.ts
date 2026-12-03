import type { SalonMetaAccount } from "@/lib/meta/accounts";
import type { ToolContext } from "./tools/types";

export function buildToolContext(
  salon: { id: string; name: string; timezone: string },
  account: SalonMetaAccount,
): ToolContext {
  return {
    salonId: salon.id,
    salonName: salon.name,
    timezone: salon.timezone,
    adAccountId: account.ad_account_id,
    pageId: account.page_id,
    igAccountId: account.ig_account_id,
    currency: account.currency ?? "TRY",
    dailyBudgetCap: Number(account.daily_budget_cap),
    targetLat: account.target_lat,
    targetLng: account.target_lng,
    targetRadiusKm: Number(account.target_radius_km),
    whatsappNumber: account.whatsapp_number,
  };
}

// Ayın ilk günü, İstanbul saatiyle (ai_usage.month ile aynı hesap)
export function usageMonth(now = new Date()): string {
  const ym = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit" }).format(now);
  return `${ym}-01`;
}

export function monthlyTokenLimit(): number {
  return Number(process.env.AI_MONTHLY_TOKEN_LIMIT) || 200_000;
}
