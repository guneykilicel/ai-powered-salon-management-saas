import { z } from "zod";
import { metaGet, metaPost } from "@/lib/meta/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSalonImages } from "@/lib/ai/salon-images";
import { CAMPAIGN_TEMPLATES, DESTINATIONS, TEMPLATE_KEYS } from "@/lib/ai/templates";
import { assertCanWrite, assertInAccount, fromMinor, toMinor, ToolError } from "./meta-guard";
import { defineTool, type ToolContext } from "./types";

// Yazma araçları: model çağırdığında yalnız propose() çalışır (doğrulama +
// onay kartı metni). run() ancak salon sahibi kartı onaylayınca, propose()
// aynı girdiyle yeniden doğrulandıktan sonra çalışır (lib/ai/actions.ts).

const OBJECT_LABELS = { campaign: "kampanya", adset: "reklam seti", ad: "reklam" } as const;
const tl = (n: number) => `${n.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} TL`;

function assertUnderCap(amount: number, ctx: ToolContext) {
  if (amount > ctx.dailyBudgetCap) {
    throw new ToolError(
      `Günlük ${tl(amount)} platformun bu salon için koyduğu ${tl(ctx.dailyBudgetCap)} günlük tavanı aşıyor.`,
    );
  }
}

// Bir kampanyanın (silinmemiş) reklam setlerinin günlük bütçe toplamı
async function campaignDailyTotal(campaignId: string, ctx: ToolContext): Promise<number> {
  const { data: campaign } = await metaGet<{ daily_budget?: string }>(campaignId, { fields: "daily_budget" });
  if (campaign.daily_budget) return fromMinor(campaign.daily_budget) ?? 0;
  const { data } = await metaGet<{ data: { daily_budget?: string }[] }>(`${ctx.adAccountId}/adsets`, {
    fields: "daily_budget",
    limit: 100,
    filtering: JSON.stringify([
      { field: "campaign.id", operator: "EQUAL", value: campaignId },
      { field: "effective_status", operator: "NOT_IN", value: ["DELETED", "ARCHIVED"] },
    ]),
  });
  return data.data.reduce((t, s) => t + (fromMinor(s.daily_budget) ?? 0), 0);
}

export const pauseOrResume = defineTool({
  name: "pause_or_resume",
  description:
    "Bir kampanyayı, reklam setini ya da reklamı duraklatır veya yeniden yayına alır. Salon sahibinin onayına sunulur. " +
    "Yeniden yayına almak para harcatır; günlük bütçe platform tavanını aşıyorsa önerilemez.",
  kind: "write",
  schema: z.object({
    object_type: z.enum(["campaign", "adset", "ad"]),
    object_id: z.string(),
    action: z.enum(["pause", "resume"]),
  }),
  async propose(input, ctx) {
    await assertCanWrite(ctx);
    await assertInAccount(input.object_id, ctx);
    const { data } = await metaGet<{ name: string; daily_budget?: string }>(input.object_id, {
      fields: input.object_type === "ad" ? "name" : "name,daily_budget",
    });
    const label = OBJECT_LABELS[input.object_type];
    if (input.action === "pause") {
      return { summary: `"${data.name}" ${label} duraklatılacak.`, amountTry: null };
    }
    const daily =
      input.object_type === "campaign"
        ? await campaignDailyTotal(input.object_id, ctx)
        : (fromMinor(data.daily_budget) ?? null);
    if (daily !== null) assertUnderCap(daily, ctx);
    return {
      summary: `"${data.name}" ${label} yeniden yayına alınacak${daily ? ` (günlük ${tl(daily)} harcanabilir)` : ""}.`,
      amountTry: daily,
    };
  },
  async run(input) {
    await metaPost(input.object_id, { status: input.action === "pause" ? "PAUSED" : "ACTIVE" });
    return { ok: true };
  },
});

export const updateBudget = defineTool({
  name: "update_budget",
  description:
    "Bir reklam setinin (ya da kampanya bütçeli kampanyanın) günlük bütçesini değiştirir. Salon sahibinin onayına sunulur. " +
    "Yeni bütçe platformun günlük tavanını aşamaz.",
  kind: "write",
  schema: z.object({
    object_type: z.enum(["campaign", "adset"]),
    object_id: z.string(),
    daily_budget_try: z.number().positive().max(100000),
  }),
  async propose(input, ctx) {
    await assertCanWrite(ctx);
    await assertInAccount(input.object_id, ctx);
    assertUnderCap(input.daily_budget_try, ctx);
    const { data } = await metaGet<{ name: string; daily_budget?: string }>(input.object_id, { fields: "name,daily_budget" });
    const current = fromMinor(data.daily_budget);
    if (current === null) {
      throw new ToolError(
        input.object_type === "campaign"
          ? "Bu kampanyanın bütçesi reklam seti düzeyinde; reklam setinin bütçesini değiştir."
          : "Bu reklam setinin günlük bütçesi yok (kampanya düzeyinde ya da toplam bütçeli).",
      );
    }
    return {
      summary: `"${data.name}" ${OBJECT_LABELS[input.object_type]} günlük bütçesi ${tl(current)} → ${tl(input.daily_budget_try)} olacak.`,
      amountTry: input.daily_budget_try,
    };
  },
  async run(input) {
    await metaPost(input.object_id, { daily_budget: toMinor(input.daily_budget_try) });
    return { ok: true };
  },
});

// Instagram DM reklamı için reklamı yayınlayacak Instagram hesabı: tabloda
// yoksa hesaptaki mevcut reklamlardan bulunur ve kaydedilir.
async function resolveInstagramAccount(ctx: ToolContext): Promise<string | null> {
  if (ctx.igAccountId) return ctx.igAccountId;
  const { data } = await metaGet<{ data: { creative?: { instagram_user_id?: string } }[] }>(`${ctx.adAccountId}/ads`, {
    fields: "creative{instagram_user_id}",
    limit: 25,
  });
  const found = data.data.find((a) => a.creative?.instagram_user_id)?.creative?.instagram_user_id ?? null;
  if (found) {
    await createAdminClient().from("salon_meta_accounts").update({ ig_account_id: found }).eq("salon_id", ctx.salonId);
    ctx.igAccountId = found;
  }
  return found;
}

const createCampaignSchema = z.object({
  template: z.enum(TEMPLATE_KEYS),
  destination: z.enum(["instagram_direct", "whatsapp"]).default("instagram_direct"),
  campaign_name: z.string().min(3).max(80),
  daily_budget_try: z.number().positive().max(100000),
  primary_text: z.string().min(20).max(1500).describe("Reklamın ana metni (Türkçe, emoji kullanılabilir)"),
  headline: z.string().min(3).max(60).describe("Kısa başlık"),
  image_url: z.string().url().describe("list_salon_images listesinden bir görselin url'si"),
  age_min: z.number().int().min(18).max(65).default(20),
  age_max: z.number().int().min(18).max(65).default(55),
});
type CreateCampaignInput = z.infer<typeof createCampaignSchema>;

async function validateCreate(input: CreateCampaignInput, ctx: ToolContext) {
  assertUnderCap(input.daily_budget_try, ctx);
  await assertCanWrite(ctx);
  if (input.age_min > input.age_max) throw new ToolError("Yaş aralığı geçersiz.");
  if (!ctx.pageId) throw new ToolError("Salonun Facebook sayfası tanımlı değil.");
  if (ctx.targetLat === null || ctx.targetLng === null) {
    throw new ToolError("Salonun konumu tanımlı değil; konum hedefli kampanya kurulamaz. Platform yöneticisinden konumun girilmesini iste.");
  }
  const images = await getSalonImages(ctx.salonId);
  const image = images.find((i) => i.url === input.image_url);
  if (!image) throw new ToolError("Görsel salonun görsellerinden biri olmalı; önce list_salon_images çağır.");
  if (input.destination === "instagram_direct" && !(await resolveInstagramAccount(ctx))) {
    throw new ToolError("Salonun Instagram hesabı bulunamadı; Instagram DM reklamı kurulamaz.");
  }
  if (input.destination === "whatsapp" && !ctx.whatsappNumber) {
    throw new ToolError("Salonun WhatsApp numarası tanımlı değil; WhatsApp reklamı kurulamaz.");
  }
  return image;
}

export const createCampaignFromTemplate = defineTool({
  name: "create_campaign_from_template",
  description:
    "Hazır kadın kuaförü şablonuyla yeni bir mesaj kampanyası kurar: kampanya + reklam seti (salon çevresi, kadın, yaş aralığı) + reklam. " +
    "Hepsi DURAKLATILMIŞ oluşturulur, para harcamaz; yayına almak için ayrıca publish_campaign gerekir. Salon sahibinin onayına sunulur. " +
    "Önce list_salon_images ile görsel seç. destination: instagram_direct (Instagram DM'e mesaj) ya da whatsapp. " +
    "Şablonlar: " + Object.entries(CAMPAIGN_TEMPLATES).map(([k, v]) => `${k} (${v.label}: ${v.hint})`).join("; "),
  kind: "write",
  schema: createCampaignSchema,
  async propose(input, ctx) {
    const image = await validateCreate(input, ctx);
    const dest = DESTINATIONS[input.destination].label;
    return {
      summary:
        `Yeni kampanya kurulacak (duraklatılmış, yayına alınmayacak): "${input.campaign_name}". ` +
        `${dest}'e mesaj attıran reklam; salonun ${ctx.targetRadiusKm} km çevresindeki ${input.age_min}-${input.age_max} yaş kadınlar; ` +
        `yayına alınınca günlük ${tl(input.daily_budget_try)}. Görsel: ${image.label}. ` +
        `Başlık: "${input.headline}". Metin: "${input.primary_text.slice(0, 160)}${input.primary_text.length > 160 ? "…" : ""}"`,
      amountTry: input.daily_budget_try,
    };
  },
  async run(input, ctx) {
    await validateCreate(input, ctx);
    const destination = DESTINATIONS[input.destination].metaDestination;
    let campaignId: string | null = null;
    try {
      const imageHash = await uploadImage(input.image_url, ctx);
      const campaign = await metaPost<{ id: string }>(`${ctx.adAccountId}/campaigns`, {
        name: input.campaign_name,
        objective: "OUTCOME_ENGAGEMENT",
        status: "PAUSED",
        buying_type: "AUCTION",
        special_ad_categories: "[]",
        is_adset_budget_sharing_enabled: false,
      });
      campaignId = campaign.data.id;

      const instagram = destination === "INSTAGRAM_DIRECT";
      const adset = await metaPost<{ id: string }>(`${ctx.adAccountId}/adsets`, {
        name: `${input.campaign_name} — ${ctx.targetRadiusKm} km`,
        campaign_id: campaignId,
        status: "PAUSED",
        daily_budget: toMinor(input.daily_budget_try),
        billing_event: "IMPRESSIONS",
        optimization_goal: "CONVERSATIONS",
        bid_strategy: "LOWEST_COST_WITHOUT_CAP",
        destination_type: destination,
        promoted_object: JSON.stringify({ page_id: ctx.pageId }),
        targeting: JSON.stringify({
          age_min: input.age_min,
          age_max: input.age_max,
          genders: [2],
          geo_locations: {
            custom_locations: [
              { latitude: ctx.targetLat, longitude: ctx.targetLng, radius: ctx.targetRadiusKm, distance_unit: "kilometer" },
            ],
            location_types: ["home", "recent"],
          },
          ...(instagram && {
            publisher_platforms: ["instagram"],
            instagram_positions: ["stream", "story", "reels", "explore_home", "profile_feed"],
          }),
          targeting_automation: { advantage_audience: 0 },
        }),
      });

      const creative = await metaPost<{ id: string }>(`${ctx.adAccountId}/adcreatives`, {
        name: input.campaign_name,
        object_story_spec: JSON.stringify({
          page_id: ctx.pageId,
          ...(instagram && { instagram_user_id: ctx.igAccountId }),
          link_data: {
            image_hash: imageHash,
            message: input.primary_text,
            name: input.headline,
            link: instagram ? "https://www.instagram.com/" : "https://api.whatsapp.com/send",
            call_to_action: instagram
              ? { type: "INSTAGRAM_MESSAGE", value: { app_destination: "INSTAGRAM_DIRECT" } }
              : { type: "WHATSAPP_MESSAGE", value: { app_destination: "WHATSAPP" } },
          },
        }),
      });

      const ad = await metaPost<{ id: string }>(`${ctx.adAccountId}/ads`, {
        name: input.campaign_name,
        adset_id: adset.data.id,
        creative: JSON.stringify({ creative_id: creative.data.id }),
        status: "PAUSED",
      });

      return { campaign_id: campaignId, adset_id: adset.data.id, ad_id: ad.data.id, status: "PAUSED" };
    } catch (e) {
      // Yarım kalan kurulumu geri al: kampanyayı silmek altındakileri de siler.
      if (campaignId) await metaPost(campaignId, { status: "DELETED" }).catch(() => {});
      throw e;
    }
  },
});

async function uploadImage(url: string, ctx: ToolContext): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new ToolError("Görsel indirilemedi.");
  const bytes = Buffer.from(await res.arrayBuffer()).toString("base64");
  const { data } = await metaPost<{ images: Record<string, { hash: string }> }>(`${ctx.adAccountId}/adimages`, { bytes });
  const hash = Object.values(data.images)[0]?.hash;
  if (!hash) throw new ToolError("Görsel Meta'ya yüklenemedi.");
  return hash;
}

export const publishCampaign = defineTool({
  name: "publish_campaign",
  description:
    "Duraklatılmış bir kampanyayı tüm reklam setleri ve reklamlarıyla birlikte yayına alır — PARA HARCAMAYA BAŞLAR. " +
    "Salon sahibinin onayına sunulur; toplam günlük bütçe platform tavanını aşamaz.",
  kind: "write",
  schema: z.object({ campaign_id: z.string() }),
  async propose(input, ctx) {
    await assertCanWrite(ctx);
    await assertInAccount(input.campaign_id, ctx);
    const { data } = await metaGet<{ name: string }>(input.campaign_id, { fields: "name" });
    const daily = await campaignDailyTotal(input.campaign_id, ctx);
    assertUnderCap(daily, ctx);
    return {
      summary: `"${data.name}" kampanyası tüm reklamlarıyla YAYINA ALINACAK ve günlük en fazla ${tl(daily)} harcanmaya başlanacak.`,
      amountTry: daily,
    };
  },
  async run(input, ctx) {
    const filtering = JSON.stringify([
      { field: "campaign.id", operator: "EQUAL", value: input.campaign_id },
      { field: "effective_status", operator: "NOT_IN", value: ["DELETED", "ARCHIVED"] },
    ]);
    const [adsets, ads] = await Promise.all([
      metaGet<{ data: { id: string }[] }>(`${ctx.adAccountId}/adsets`, { fields: "id", limit: 100, filtering }),
      metaGet<{ data: { id: string }[] }>(`${ctx.adAccountId}/ads`, { fields: "id", limit: 100, filtering }),
    ]);
    for (const ad of ads.data.data) await metaPost(ad.id, { status: "ACTIVE" });
    for (const set of adsets.data.data) await metaPost(set.id, { status: "ACTIVE" });
    await metaPost(input.campaign_id, { status: "ACTIVE" });
    return { ok: true, adsets: adsets.data.data.length, ads: ads.data.data.length };
  },
});

export const WRITE_TOOLS = [pauseOrResume, updateBudget, createCampaignFromTemplate, publishCampaign];
