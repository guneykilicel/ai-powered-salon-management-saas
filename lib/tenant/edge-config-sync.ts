import { createPublicClient } from "@/lib/supabase/public-client";

export const EDGE_CONFIG_ITEM_KEY = "tenant-domains";

export type TenantMapEntry = { salonId: string; slug: string; status: string };

// byDomain: literal host eşleşmesi — custom domain'ler ve (varsa) doğru
// ortamda oluşturulmuş platform subdomain'ler.
// bySlug: TÜM aktif salonlar, salons.slug ile anahtarlanmış — salon_domains'e
// hangi ortamda yazıldığından bağımsız (bkz. resolveTenantFromDb/resolveTenantFromEdgeConfig).
export type TenantDomainMap = {
  byDomain: Record<string, TenantMapEntry>;
  bySlug: Record<string, TenantMapEntry>;
};

// resolveTenantFromDb ile aynı anon/publishable client — RLS zaten sadece
// status='active' salonları döndürüyor, bu yüzden askıya alınmış salonlar
// haritaya hiç girmiyor (proxy bunlar için Postgres fallback'e düşüp aynı
// mevcut "bulunamadı" davranışını üretiyor).
const publicClient = createPublicClient();

export async function buildTenantDomainMap(): Promise<TenantDomainMap> {
  const { data: domains, error } = await publicClient
    .from("salon_domains")
    .select("domain, salon_id");

  if (error) throw error;

  const { data: salons, error: salonsError } = await publicClient
    .from("salons")
    .select("id, slug, status");

  if (salonsError) throw salonsError;

  const salonById = new Map((salons ?? []).map((s) => [s.id, s]));

  const byDomain: TenantDomainMap["byDomain"] = {};
  for (const row of domains ?? []) {
    const salon = salonById.get(row.salon_id);
    if (!salon) continue;
    byDomain[row.domain] = { salonId: salon.id, slug: salon.slug, status: salon.status };
  }

  const bySlug: TenantDomainMap["bySlug"] = {};
  for (const salon of salons ?? []) {
    bySlug[salon.slug] = { salonId: salon.id, slug: salon.slug, status: salon.status };
  }

  return { byDomain, bySlug };
}

export async function syncTenantDomainsToEdgeConfig() {
  const map = await buildTenantDomainMap();

  const teamQuery = process.env.VERCEL_TEAM_ID
    ? `?teamId=${process.env.VERCEL_TEAM_ID}`
    : "";

  const res = await fetch(
    `https://api.vercel.com/v1/edge-config/${process.env.EDGE_CONFIG_ID}/items${teamQuery}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${process.env.VERCEL_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        items: [{ operation: "upsert", key: EDGE_CONFIG_ITEM_KEY, value: map }],
      }),
    },
  );

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Edge Config sync failed: ${res.status} ${body}`);
  }

  return {
    domainCount: Object.keys(map.byDomain).length,
    slugCount: Object.keys(map.bySlug).length,
  };
}
