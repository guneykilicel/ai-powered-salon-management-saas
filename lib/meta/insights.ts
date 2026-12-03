import { metaGet, type MetaClientOptions } from "./client";

// Click-to-WhatsApp / Messenger / Instagram DM reklamlarının asıl sonucu:
// reklamdan başlatılan mesajlaşma (7 günlük tıklama sonrası atıf).
export const MESSAGING_STARTED = "onsite_conversion.messaging_conversation_started_7d";

export type DatePreset = "today" | "yesterday" | "last_7d" | "last_14d" | "last_30d" | "this_month" | "last_month";

type Action = { action_type: string; value: string };

export type InsightsRow = {
  spend?: string;
  impressions?: string;
  reach?: string;
  clicks?: string;
  actions?: Action[];
  date_start?: string;
  date_stop?: string;
};

export type InsightsSummary = {
  spend: number;
  impressions: number;
  reach: number;
  clicks: number;
  messages: number;
  // Mesaj yoksa hesaplanamaz
  costPerMessage: number | null;
};

const num = (v: string | undefined) => (v ? Number(v) || 0 : 0);

export function actionValue(actions: Action[] | undefined, type: string): number {
  return num(actions?.find((a) => a.action_type === type)?.value);
}

export function summarizeInsights(row: InsightsRow | undefined): InsightsSummary {
  const spend = num(row?.spend);
  const messages = actionValue(row?.actions, MESSAGING_STARTED);
  return {
    spend,
    impressions: num(row?.impressions),
    reach: num(row?.reach),
    clicks: num(row?.clicks),
    messages,
    costPerMessage: messages > 0 ? Math.round((spend / messages) * 100) / 100 : null,
  };
}

const SUMMARY_FIELDS = "spend,impressions,reach,clicks,actions";

// Reklam hesabının (ya da bir kampanya/set/reklamın) verilen dönem özeti.
// Harcama yoksa Meta boş dizi döner → sıfırlı özet.
export async function getInsightsSummary(
  objectId: string,
  preset: DatePreset,
  options?: MetaClientOptions,
): Promise<InsightsSummary> {
  const { data } = await metaGet<{ data: InsightsRow[] }>(
    `${objectId}/insights`,
    { fields: SUMMARY_FIELDS, date_preset: preset },
    options,
  );
  return summarizeInsights(data.data[0]);
}

export type DailyPoint = { day: string; spend: number; messages: number };

// Gün gün harcama ve mesaj (grafik için). Harcama olmayan günler Meta'dan
// gelmez; grafik boşlukları kendisi doldurur.
export async function getDailyInsights(
  adAccountId: string,
  preset: DatePreset,
  options?: MetaClientOptions,
): Promise<DailyPoint[]> {
  const { data } = await metaGet<{ data: InsightsRow[] }>(
    `${adAccountId}/insights`,
    { fields: "spend,actions", date_preset: preset, time_increment: 1, limit: 100 },
    options,
  );
  return data.data
    .filter((r) => r.date_start)
    .map((r) => ({ day: r.date_start!, spend: num(r.spend), messages: actionValue(r.actions, MESSAGING_STARTED) }));
}

// [from, to] arası her günü (YYYY-MM-DD) üretir, eksik günleri 0 ile doldurur.
export function fillDays(points: DailyPoint[], from: string, to: string): DailyPoint[] {
  const byDay = new Map(points.map((p) => [p.day, p]));
  const out: DailyPoint[] = [];
  for (let d = new Date(`${from}T12:00:00Z`); d <= new Date(`${to}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
    const day = d.toISOString().slice(0, 10);
    out.push(byDay.get(day) ?? { day, spend: 0, messages: 0 });
  }
  return out;
}
