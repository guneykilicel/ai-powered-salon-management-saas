import { get } from "@vercel/edge-config";
import { createPublicClient } from "@/lib/supabase/public-client";
import { EDGE_CONFIG_ITEM_KEY, type TenantDomainMap } from "@/lib/tenant/edge-config-sync";
import { extractPlatformSubdomainSlug } from "@/lib/tenant/subdomain";

export type TenantMapEntry = {
  id: string;
  slug: string;
  status: "active" | "suspended" | "trial";
};

// Edge Config store bağlı değilse (örn. yerel geliştirme .env.local'de
// EDGE_CONFIG yoksa) @vercel/edge-config sessizce hata fırlatır — bu durumda
// her zaman Postgres fallback'e düşülür.
export async function resolveTenantFromEdgeConfig(
  host: string,
): Promise<TenantMapEntry | null> {
  try {
    const map = await get<TenantDomainMap>(EDGE_CONFIG_ITEM_KEY);
    if (!map) return null;

    const exact = map.byDomain?.[host];
    if (exact) {
      return { id: exact.salonId, slug: exact.slug, status: exact.status as TenantMapEntry["status"] };
    }

    const slug = extractPlatformSubdomainSlug(host);
    const bySlug = slug ? map.bySlug?.[slug] : undefined;
    if (bySlug) {
      return { id: bySlug.salonId, slug: bySlug.slug, status: bySlug.status as TenantMapEntry["status"] };
    }

    return null;
  } catch {
    return null;
  }
}

// Anon/publishable client — salon_domains herkese açık okunabilir (proxy'nin
// host çözümlemesi için), salons ise sadece status='active' olanları döner
// (RLS: salons_public_read). Edge Config önbelleği bu sorgunun önüne
// eklendi, bu fonksiyon cache miss'te fallback olarak kalıyor.
const publicClient = createPublicClient();

export async function resolveTenantFromDb(
  host: string,
): Promise<TenantMapEntry | null> {
  const { data: domainRow } = await publicClient
    .from("salon_domains")
    .select("salon_id")
    .eq("domain", host)
    .maybeSingle();

  if (domainRow) {
    const { data: salon } = await publicClient
      .from("salons")
      .select("id, slug, status")
      .eq("id", domainRow.salon_id)
      .maybeSingle();
    if (salon) return salon as TenantMapEntry;
  }

  // Literal eşleşme yok — host platform-subdomain biçimindeyse (ör. başka
  // bir ortamda oluşturulmuş salon), salon_domains'teki string'e bakmadan
  // doğrudan slug'a göre çöz.
  const slug = extractPlatformSubdomainSlug(host);
  if (!slug) return null;

  const { data: salon } = await publicClient
    .from("salons")
    .select("id, slug, status")
    .eq("slug", slug)
    .maybeSingle();

  return salon as TenantMapEntry | null;
}
