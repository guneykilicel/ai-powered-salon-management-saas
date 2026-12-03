import { createAdminClient } from "@/lib/supabase/admin";
import type { Tables } from "@/lib/supabase/database.types";
import { MetaApiError, metaGet, type MetaClientOptions } from "./client";

export type SalonMetaAccount = Tables<"salon_meta_accounts">;

// Kuaförün yazdığı "100000000000002", "act_100000000000002" ya da
// Ads Manager URL'sinden kopyalanmış "act=1287…" biçimlerini tek forma getirir.
export function normalizeAdAccountId(raw: string): string | null {
  const digits = raw.trim().replace(/^act[_=]?/i, "");
  return /^[0-9]{5,20}$/.test(digits) ? `act_${digits}` : null;
}

// Salonun Meta bağlantısı. Çağıran taraf salonun yetkisini zaten doğrulamış
// olmalı (getPanelSalon / owner guard); service-role ile okunur ki AI araçları
// gibi sunucu akışları da kullanabilsin.
export async function getSalonMetaAccount(salonId: string): Promise<SalonMetaAccount | null> {
  const { data, error } = await createAdminClient()
    .from("salon_meta_accounts")
    .select("*")
    .eq("salon_id", salonId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

// Meta account_status: 1 aktif, 2 devre dışı, 3 ödenmemiş bakiye, 7 risk
// incelemesi, 8 ödeme bekliyor, 9 ödemesiz süre, 100/101 kapanıyor/kapalı
export const AD_ACCOUNT_STATUS_LABELS: Record<number, string> = {
  1: "Aktif",
  2: "Devre dışı",
  3: "Ödenmemiş bakiye",
  7: "Risk incelemesinde",
  8: "Ödeme bekleniyor",
  9: "Ödeme süresi içinde",
  100: "Kapanmak üzere",
  101: "Kapalı",
};

export type VerifiedAccess = {
  adAccount: {
    id: string;
    name: string;
    currency: string;
    timezone: string;
    status: number;
    // Platform token'ı bu hesapta reklam oluşturup düzenleyebilir mi
    // (user_tasks'ta ADVERTISE/MANAGE). Okuma için gerekmez.
    canWrite: boolean;
  };
  page: { id: string; name: string } | null;
};

export type VerifyResult =
  | { ok: true; access: VerifiedAccess }
  | { ok: false; reason: "invalid_id" | "no_ad_account_access" | "no_page_access" | "token" | "rate_limit" | "error"; message: string };

type PortfolioPage = { id: string; name: string; permitted_tasks?: string[] };

// Partner olarak paylaşılan sayfa, platform token'ıyla doğrudan okunamıyor
// (Meta, kişisel sayfa ataması ya da App Review gerektiren "Page Public
// Metadata Access" istiyor). Bu yüzden sayfa, platform portföyünün paylaşılan
// (client_pages) ve kendi (owned_pages) sayfa listelerinde aranır; reklam
// verebilmek için ADVERTISE yetkisi şart.
async function findSharedPage(pageId: string, options?: MetaClientOptions): Promise<VerifiedAccess["page"]> {
  const portfolioId = process.env.NEXT_PUBLIC_META_PARTNER_BM_ID;
  if (!portfolioId) throw new MetaApiError("NEXT_PUBLIC_META_PARTNER_BM_ID tanımlı değil.", "other", null, null, 0, null);

  for (const edge of ["client_pages", "owned_pages"]) {
    let after: string | undefined;
    // Pilot ölçeğinde birkaç sayfa yeterli; sonsuz döngüye karşı üst sınır
    for (let i = 0; i < 10; i++) {
      const { data } = await metaGet<{ data: PortfolioPage[]; paging?: { cursors?: { after?: string }; next?: string } }>(
        `${portfolioId}/${edge}`,
        { fields: "id,name,permitted_tasks", limit: 100, after },
        options,
      );
      const match = data.data.find((p) => p.id === pageId);
      if (match) {
        const canAdvertise =
          edge === "owned_pages" || (match.permitted_tasks ?? []).some((t) => t.endsWith("ADVERTISE"));
        return canAdvertise ? { id: match.id, name: match.name } : null;
      }
      if (!data.paging?.next) break;
      after = data.paging.cursors?.after;
    }
  }
  return null;
}

// Platform token'ının bu reklam hesabına (ve sayfaya) gerçekten erişip
// erişmediğini Meta'ya sorar. Salonun partner paylaşımını tamamlayıp
// tamamlamadığını anlamanın tek güvenilir yolu bu.
export async function verifyAccess(
  rawAdAccountId: string,
  pageId: string | null,
  options?: MetaClientOptions,
): Promise<VerifyResult> {
  const adAccountId = normalizeAdAccountId(rawAdAccountId);
  if (!adAccountId) {
    return { ok: false, reason: "invalid_id", message: "Reklam hesabı numarası geçersiz." };
  }
  if (pageId !== null && !/^[0-9]+$/.test(pageId)) {
    return { ok: false, reason: "invalid_id", message: "Sayfa numarası geçersiz." };
  }

  try {
    const { data: acc } = await metaGet<{
      id: string;
      name: string;
      currency: string;
      timezone_name: string;
      account_status: number;
      user_tasks?: string[];
    }>(adAccountId, { fields: "name,currency,timezone_name,account_status,user_tasks" }, options);

    let page: VerifiedAccess["page"] = null;
    if (pageId) {
      page = await findSharedPage(pageId, options);
      if (!page) {
        return { ok: false, reason: "no_page_access", message: "Facebook sayfası henüz bizimle paylaşılmamış." };
      }
    }

    return {
      ok: true,
      access: {
        adAccount: {
          id: acc.id,
          name: acc.name,
          currency: acc.currency,
          timezone: acc.timezone_name,
          status: acc.account_status,
          canWrite: (acc.user_tasks ?? []).some((t) => t === "ADVERTISE" || t === "MANAGE"),
        },
        page,
      },
    };
  } catch (e) {
    if (!(e instanceof MetaApiError)) throw e;
    switch (e.kind) {
      case "not_found":
      case "permission":
        return { ok: false, reason: "no_ad_account_access", message: "Reklam hesabı henüz bizimle paylaşılmamış." };
      case "auth":
        return { ok: false, reason: "token", message: "Platformun Meta bağlantısında sorun var, lütfen bize haber verin." };
      case "rate_limit":
        return { ok: false, reason: "rate_limit", message: "Meta şu an çok yoğun, birkaç dakika sonra tekrar deneyin." };
      default:
        return { ok: false, reason: "error", message: "Meta'ya ulaşılamadı, lütfen tekrar deneyin." };
    }
  }
}
