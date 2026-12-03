// Meta Graph / Marketing API istemcisi. Yalnız sunucuda kullanılır: tüm
// salonların reklam hesaplarına erişen tek platform token'ı (ajans/partner
// modeli, bkz. docs/meta-reklam-plan.md) env'den okunur ve istemciye asla
// gönderilmez. Token'ı hata mesajlarına ya da loglara yazmamaya dikkat.

export const GRAPH_API_VERSION = "v23.0";
// E2E testlerinde sahte Graph sunucusuna yönlendirmek için değiştirilebilir
const GRAPH_BASE = `${process.env.META_GRAPH_BASE_URL ?? "https://graph.facebook.com"}/${GRAPH_API_VERSION}`;

// Graph API hata kodları:
// https://developers.facebook.com/docs/graph-api/guides/error-handling
const RATE_LIMIT_CODES = new Set([4, 17, 32, 613]);
const AUTH_CODES = new Set([102, 190]);
const PERMISSION_CODES = new Set([10, 200, 294]);

export type MetaErrorKind = "rate_limit" | "auth" | "permission" | "not_found" | "other";

export class MetaApiError extends Error {
  constructor(
    message: string,
    readonly kind: MetaErrorKind,
    readonly code: number | null,
    readonly subcode: number | null,
    readonly status: number,
    readonly fbtraceId: string | null,
    // Meta'nın son kullanıcıya yönelik açıklaması (hesap diline göre, ör. Türkçe)
    readonly userMessage: string | null = null,
  ) {
    super(message);
    this.name = "MetaApiError";
  }
}

type GraphErrorBody = {
  message?: string;
  code?: number;
  error_subcode?: number;
  fbtrace_id?: string;
  error_user_title?: string;
  error_user_msg?: string;
};

export function classifyMetaError(status: number, err: GraphErrorBody): MetaErrorKind {
  const code = err.code ?? -1;
  // 80000–80014: Marketing API business use case (hesap başına) limitleri
  if (RATE_LIMIT_CODES.has(code) || (code >= 80000 && code <= 80014) || status === 429) {
    return "rate_limit";
  }
  if (AUTH_CODES.has(code)) return "auth";
  // 100 + subcode 33: nesne yok ya da bu token ile görülemiyor (paylaşım kaldırılmış)
  if (code === 100 && err.error_subcode === 33) return "not_found";
  if (PERMISSION_CODES.has(code) || (code >= 200 && code < 300)) return "permission";
  return "other";
}

export type MetaUsage = {
  // Hesap başına kullanım yüzdelerinin en yükseği (0–100); 100'e yaklaşınca yavaşla
  maxPercent: number;
  // Limit aşıldıysa Meta'nın bildirdiği bekleme süresi (dakika)
  regainAccessMinutes: number;
};

// x-business-use-case-usage: {"<hesap id>":[{call_count, total_cputime,
// total_time, estimated_time_to_regain_access, ...}]}
// x-app-usage / x-ad-account-usage: {call_count, total_cputime, total_time} gibi
export function parseUsageHeaders(headers: Headers): MetaUsage | null {
  const percents: number[] = [];
  let regain = 0;

  const collect = (entry: Record<string, unknown>) => {
    for (const key of ["call_count", "total_cputime", "total_time", "acc_id_util_pct"]) {
      const v = entry[key];
      if (typeof v === "number") percents.push(v);
    }
    const r = entry.estimated_time_to_regain_access;
    if (typeof r === "number") regain = Math.max(regain, r);
  };

  for (const name of ["x-business-use-case-usage", "x-app-usage", "x-ad-account-usage"]) {
    const raw = headers.get(name);
    if (!raw) continue;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (name === "x-business-use-case-usage" && parsed && typeof parsed === "object") {
        for (const list of Object.values(parsed as Record<string, unknown>)) {
          if (Array.isArray(list)) list.forEach((e) => e && typeof e === "object" && collect(e));
        }
      } else if (parsed && typeof parsed === "object") {
        collect(parsed as Record<string, unknown>);
      }
    } catch {
      // Bozuk başlık: kullanım bilgisi yokmuş gibi davran
    }
  }

  if (percents.length === 0 && regain === 0) return null;
  return { maxPercent: Math.max(0, ...percents), regainAccessMinutes: regain };
}

type Params = Record<string, string | number | boolean | undefined>;

export type MetaClientOptions = {
  token?: string;
  fetch?: typeof fetch;
};

export type MetaResponse<T> = { data: T; usage: MetaUsage | null };

function getToken(options?: MetaClientOptions): string {
  const token = options?.token ?? process.env.META_SYSTEM_USER_TOKEN;
  if (!token) {
    throw new MetaApiError("META_SYSTEM_USER_TOKEN tanımlı değil.", "auth", null, null, 0, null);
  }
  return token;
}

async function request<T>(
  method: "GET" | "POST",
  path: string,
  params: Params,
  options?: MetaClientOptions,
): Promise<MetaResponse<T>> {
  const doFetch = options?.fetch ?? fetch;
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) body.set(k, String(v));
  }
  // Token URL'ye değil gövdeye/başlığa: sunucu loglarında URL'ler görünebilir
  const url = `${GRAPH_BASE}/${path.replace(/^\//, "")}`;
  const headers = { Authorization: `Bearer ${getToken(options)}` };

  const res =
    method === "GET"
      ? await doFetch(`${url}${body.size ? `?${body}` : ""}`, { headers, cache: "no-store" })
      : await doFetch(url, { method, headers, body, cache: "no-store" });

  const usage = parseUsageHeaders(res.headers);
  const json = (await res.json().catch(() => null)) as { error?: GraphErrorBody } | null;

  if (!res.ok || json?.error) {
    const err = json?.error ?? {};
    throw new MetaApiError(
      err.message ?? `Meta API hatası (HTTP ${res.status})`,
      classifyMetaError(res.status, err),
      err.code ?? null,
      err.error_subcode ?? null,
      res.status,
      err.fbtrace_id ?? null,
      [err.error_user_title, err.error_user_msg].filter(Boolean).join(": ") || null,
    );
  }

  return { data: json as T, usage };
}

export function metaGet<T>(path: string, params: Params = {}, options?: MetaClientOptions) {
  return request<T>("GET", path, params, options);
}

export function metaPost<T>(path: string, params: Params = {}, options?: MetaClientOptions) {
  return request<T>("POST", path, params, options);
}
