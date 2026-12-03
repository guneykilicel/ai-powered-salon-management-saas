// Supabase Management API — custom domain doğrulandığında o domain'in
// /auth/callback'ini Auth redirect URL allow-list'ine ekler. Wildcard
// (*.localhost veya *.platform-domain.com) sadece otomatik subdomain'leri
// kapsıyor, custom domain'ler için ayrı ayrı eklenmesi gerekiyor — yoksa
// Google OAuth o domainde sessizce 400 ile bozulur.
const SUPABASE_PROJECT_REF = "vhjxxhjjbjjcfbelhoiv";
const MANAGEMENT_API_BASE = "https://api.supabase.com/v1";

async function managementFetch(path: string, init?: RequestInit) {
  const res = await fetch(`${MANAGEMENT_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Supabase Management API hatası: ${res.status} ${body}`);
  }
  return res.json();
}

export async function addAuthRedirectUrl(domain: string): Promise<void> {
  const redirectUrl = `https://${domain}/auth/callback`;

  const config = await managementFetch(
    `/projects/${SUPABASE_PROJECT_REF}/config/auth`,
  );

  const existing: string = config.uri_allow_list ?? "";
  const urls = existing
    .split(",")
    .map((u: string) => u.trim())
    .filter(Boolean);

  if (urls.includes(redirectUrl)) return;

  urls.push(redirectUrl);

  await managementFetch(`/projects/${SUPABASE_PROJECT_REF}/config/auth`, {
    method: "PATCH",
    body: JSON.stringify({ uri_allow_list: urls.join(",") }),
  });
}

export async function removeAuthRedirectUrl(domain: string): Promise<void> {
  const redirectUrl = `https://${domain}/auth/callback`;

  const config = await managementFetch(
    `/projects/${SUPABASE_PROJECT_REF}/config/auth`,
  );

  const existing: string = config.uri_allow_list ?? "";
  const urls = existing
    .split(",")
    .map((u: string) => u.trim())
    .filter((u: string) => u && u !== redirectUrl);

  await managementFetch(`/projects/${SUPABASE_PROJECT_REF}/config/auth`, {
    method: "PATCH",
    body: JSON.stringify({ uri_allow_list: urls.join(",") }),
  });
}
