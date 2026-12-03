import { SLUG_REGEX } from "@/lib/onboarding/slug";

function getPlatformRootDomain(): string {
  return process.env.NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN ?? "localhost:3000";
}

// Host "{slug}.{ROOT}" biçimindeyse slug'ı çıkarır — ROOT her zaman ÇALIŞAN
// ORTAMIN kendi NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN'i, salon_domains'e hangi
// ortamda yazıldığından bağımsız. SLUG_REGEX nokta içeremediği için bu,
// gerçek custom domain'lerle (her zaman en az bir nokta) asla karışmaz.
export function extractPlatformSubdomainSlug(host: string): string | null {
  const suffix = `.${getPlatformRootDomain()}`;
  if (!host.endsWith(suffix)) return null;
  const candidate = host.slice(0, -suffix.length);
  return SLUG_REGEX.test(candidate) ? candidate : null;
}

// Ters yön: slug'tan platform subdomain host'unu/URL'ini üretir — salon_domains'te
// saklı (ve ortam değiştiğinde bayatlayabilen) domain string'ine hiç bakmadan.
export function getPlatformSubdomainHost(slug: string): string {
  return `${slug}.${getPlatformRootDomain()}`;
}

export function getPlatformSubdomainUrl(slug: string, path = ""): string {
  const rootDomain = getPlatformRootDomain();
  const protocol = rootDomain.startsWith("localhost") ? "http" : "https";
  return `${protocol}://${getPlatformSubdomainHost(slug)}${path}`;
}
