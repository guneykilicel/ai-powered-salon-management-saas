import { z } from "zod";
import { metaGet } from "@/lib/meta/client";
import { AD_ACCOUNT_STATUS_LABELS } from "@/lib/meta/accounts";
import { actionValue, getDailyInsights, MESSAGING_STARTED, summarizeInsights, type InsightsRow } from "@/lib/meta/insights";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSalonImages } from "@/lib/ai/salon-images";
import { assertInAccount, fromMinor } from "./meta-guard";
import { defineTool } from "./types";

const DATE_PRESETS = ["today", "yesterday", "last_7d", "last_14d", "last_30d", "this_month", "last_month"] as const;

type Campaign = {
  id: string;
  name: string;
  status: string;
  effective_status: string;
  objective: string;
  daily_budget?: string;
  lifetime_budget?: string;
  created_time?: string;
};

export const listCampaigns = defineTool({
  name: "list_campaigns",
  description:
    "Salonun reklam hesabındaki kampanyaları listeler: ad, durum (ACTIVE/PAUSED…), amaç ve günlük bütçe (TL). Kampanya ID'lerini öğrenmek için önce bunu çağır.",
  kind: "read",
  schema: z.object({
    status: z.enum(["ACTIVE", "PAUSED", "ALL"]).default("ALL").describe("Yalnız aktifler, yalnız duraklatılanlar ya da hepsi"),
  }),
  async run(input, ctx) {
    const filtering =
      input.status === "ALL" ? undefined : JSON.stringify([{ field: "effective_status", operator: "IN", value: [input.status] }]);
    const { data } = await metaGet<{ data: Campaign[] }>(`${ctx.adAccountId}/campaigns`, {
      fields: "name,status,effective_status,objective,daily_budget,lifetime_budget,created_time",
      limit: 50,
      filtering,
    });
    return data.data.map((c) => ({
      id: c.id,
      name: c.name,
      status: c.effective_status,
      objective: c.objective,
      daily_budget_try: fromMinor(c.daily_budget),
      lifetime_budget_try: fromMinor(c.lifetime_budget),
      created: c.created_time?.slice(0, 10),
    }));
  },
});

type AdSet = {
  id: string;
  name: string;
  effective_status: string;
  campaign_id: string;
  daily_budget?: string;
  optimization_goal?: string;
  targeting?: { age_min?: number; age_max?: number; genders?: number[]; geo_locations?: unknown };
};

export const listAdSets = defineTool({
  name: "list_adsets",
  description:
    "Reklam setlerini listeler (hedefleme: yaş, cinsiyet, konum; günlük bütçe TL; optimizasyon hedefi). campaign_id verilirse yalnız o kampanyanın setleri.",
  kind: "read",
  schema: z.object({ campaign_id: z.string().optional().describe("list_campaigns'ten gelen kampanya ID'si") }),
  async run(input, ctx) {
    if (input.campaign_id) await assertInAccount(input.campaign_id, ctx);
    const { data } = await metaGet<{ data: AdSet[] }>(`${ctx.adAccountId}/adsets`, {
      fields: "name,effective_status,campaign_id,daily_budget,optimization_goal,targeting{age_min,age_max,genders,geo_locations}",
      limit: 50,
      filtering: input.campaign_id
        ? JSON.stringify([{ field: "campaign.id", operator: "EQUAL", value: input.campaign_id }])
        : undefined,
    });
    return data.data.map((s) => ({
      id: s.id,
      name: s.name,
      status: s.effective_status,
      campaign_id: s.campaign_id,
      daily_budget_try: fromMinor(s.daily_budget),
      optimization_goal: s.optimization_goal,
      age: s.targeting ? `${s.targeting.age_min ?? 18}-${s.targeting.age_max ?? 65}` : undefined,
      genders: s.targeting?.genders?.map((g) => (g === 1 ? "erkek" : "kadın")) ?? ["hepsi"],
      locations: s.targeting?.geo_locations,
    }));
  },
});

export const listAds = defineTool({
  name: "list_ads",
  description: "Reklamları listeler (ad, durum, bağlı set/kampanya). adset_id ya da campaign_id ile daraltılabilir.",
  kind: "read",
  schema: z.object({
    campaign_id: z.string().optional(),
    adset_id: z.string().optional(),
  }),
  async run(input, ctx) {
    const filter = input.adset_id
      ? { field: "adset.id", id: input.adset_id }
      : input.campaign_id
        ? { field: "campaign.id", id: input.campaign_id }
        : null;
    if (filter) await assertInAccount(filter.id, ctx);
    const { data } = await metaGet<{
      data: { id: string; name: string; effective_status: string; adset_id: string; campaign_id: string }[];
    }>(`${ctx.adAccountId}/ads`, {
      fields: "name,effective_status,adset_id,campaign_id",
      limit: 50,
      filtering: filter ? JSON.stringify([{ field: filter.field, operator: "EQUAL", value: filter.id }]) : undefined,
    });
    return data.data.map((a) => ({ id: a.id, name: a.name, status: a.effective_status, adset_id: a.adset_id, campaign_id: a.campaign_id }));
  },
});

export const getInsights = defineTool({
  name: "get_insights",
  description:
    "Reklam performansı: harcama (TL), gösterim, erişim, tıklama, gelen mesaj (WhatsApp/Messenger/Instagram DM sohbeti başlatma) ve mesaj başı maliyet. " +
    "level=account tüm hesap; campaign/adset/ad seviyesinde her nesne ayrı satır. object_id verilirse yalnız o nesne. " +
    "breakdown ile yaş, cinsiyet ya da platforma (facebook/instagram) göre kırılım. daily=true gün gün döner (yalnız account seviyesi).",
  kind: "read",
  schema: z.object({
    level: z.enum(["account", "campaign", "adset", "ad"]).default("account"),
    date_preset: z.enum(DATE_PRESETS).default("last_7d"),
    object_id: z.string().optional().describe("Kampanya/set/reklam ID'si (level ile aynı türde)"),
    breakdown: z.enum(["age", "gender", "publisher_platform"]).optional(),
    daily: z.boolean().default(false),
  }),
  async run(input, ctx) {
    if (input.daily) {
      return (await getDailyInsights(ctx.adAccountId, input.date_preset)).map((d) => ({
        day: d.day,
        spend_try: d.spend,
        messages: d.messages,
      }));
    }
    if (input.object_id) await assertInAccount(input.object_id, ctx);
    const { data } = await metaGet<{
      data: (InsightsRow & { campaign_name?: string; adset_name?: string; ad_name?: string; [k: string]: unknown })[];
    }>(`${ctx.adAccountId}/insights`, {
      level: input.level,
      date_preset: input.date_preset,
      fields: "spend,impressions,reach,clicks,actions,campaign_id,campaign_name,adset_id,adset_name,ad_id,ad_name",
      breakdowns: input.breakdown,
      limit: 100,
      filtering: input.object_id
        ? JSON.stringify([{ field: `${input.level}.id`, operator: "EQUAL", value: input.object_id }])
        : undefined,
    });
    if (data.data.length === 0) return { note: "Bu dönemde harcama yok.", date_preset: input.date_preset };
    return data.data.map((r) => {
      const s = summarizeInsights(r);
      return {
        ...(input.level !== "account" && {
          id: r[`${input.level}_id`],
          name: r[`${input.level}_name`],
        }),
        ...(input.breakdown && { [input.breakdown]: r[input.breakdown] }),
        spend_try: s.spend,
        impressions: s.impressions,
        reach: s.reach,
        clicks: s.clicks,
        messages: actionValue(r.actions, MESSAGING_STARTED),
        cost_per_message_try: s.costPerMessage,
      };
    });
  },
});

export const getAccountOverview = defineTool({
  name: "get_account_overview",
  description:
    "Reklam hesabının genel durumu: ad, durum, para birimi, hesap harcama limiti ve ona sayılan tutar, platformun bu salon için koyduğu günlük bütçe tavanı. Dönemsel harcama için get_insights kullan.",
  kind: "read",
  schema: z.object({}),
  async run(_input, ctx) {
    const { data } = await metaGet<{
      name: string;
      account_status: number;
      currency: string;
      amount_spent?: string;
      spend_cap?: string;
      disable_reason?: number;
    }>(ctx.adAccountId, { fields: "name,account_status,currency,amount_spent,spend_cap,disable_reason" });
    return {
      name: data.name,
      status: AD_ACCOUNT_STATUS_LABELS[data.account_status] ?? `Bilinmeyen (${data.account_status})`,
      currency: data.currency,
      // amount_spent hesap harcama limitine sayılan tutardır (limit sıfırlanınca sıfırlanır)
      spent_toward_account_cap_try: fromMinor(data.amount_spent),
      account_spend_cap_try: data.spend_cap && data.spend_cap !== "0" ? fromMinor(data.spend_cap) : null,
      platform_daily_budget_cap_try: ctx.dailyBudgetCap,
      target_radius_km: ctx.targetRadiusKm,
      has_target_location: ctx.targetLat !== null && ctx.targetLng !== null,
      whatsapp_number_set: ctx.whatsappNumber !== null,
    };
  },
});

// Reklamın gerçek işe etkisi: aynı dönemde salona gelen randevu ve kasaya
// giren ciro. Platformun asıl farkı — reklamı randevuyla yan yana koyar.
export const getSalonBookingsSummary = defineTool({
  name: "get_salon_bookings_summary",
  description:
    "Salonun kendi verisi: son N günde oluşturulan randevular (kaynağa göre: online, telefon, kapıdan), yeni müşteri sayısı ve kasaya giren ciro (TL). " +
    "Reklam dönemini salonun gerçek işiyle karşılaştırmak için kullan.",
  kind: "read",
  schema: z.object({ days: z.number().int().min(1).max(90).default(7) }),
  async run(input, ctx) {
    const supabase = createAdminClient();
    const since = new Date(Date.now() - input.days * 86_400_000).toISOString();
    const [appts, clients, visits] = await Promise.all([
      supabase.from("appointments").select("source, status").eq("salon_id", ctx.salonId).gte("created_at", since),
      supabase.from("clients").select("id", { count: "exact", head: true }).eq("salon_id", ctx.salonId).gte("created_at", since),
      supabase.from("visits").select("paid_total").eq("salon_id", ctx.salonId).eq("status", "paid").gte("paid_at", since),
    ]);
    const bySource: Record<string, number> = {};
    for (const a of appts.data ?? []) bySource[a.source] = (bySource[a.source] ?? 0) + 1;
    return {
      days: input.days,
      appointments_created: appts.data?.length ?? 0,
      appointments_by_source: bySource,
      cancelled_or_no_show: (appts.data ?? []).filter((a) => a.status === "cancelled" || a.status === "no_show").length,
      new_clients: clients.count ?? 0,
      paid_visits: visits.data?.length ?? 0,
      revenue_try: Math.round((visits.data ?? []).reduce((t, v) => t + Number(v.paid_total), 0) * 100) / 100,
    };
  },
});

export const listSalonImages = defineTool({
  name: "list_salon_images",
  description:
    "Salonun reklamda kullanılabilecek görselleri (sitedeki ana görsel, galeri, öncesi/sonrası, hizmet görselleri). " +
    "Yeni kampanyada görsel yalnız bu listeden seçilebilir.",
  kind: "read",
  schema: z.object({}),
  async run(_input, ctx) {
    const images = await getSalonImages(ctx.salonId);
    return images.length > 0 ? images : { note: "Salonun sitesinde görsel yok; önce panelden galeriye görsel eklenmeli." };
  },
});

export const READ_TOOLS = [
  listCampaigns,
  listAdSets,
  listAds,
  getInsights,
  getAccountOverview,
  getSalonBookingsSummary,
  listSalonImages,
];
