import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveTenantFromDb } from "@/lib/tenant/resolve";
import { joinSalonAsCustomer } from "@/lib/customer/actions";

// Ortak (tenant-agnostic) OAuth/email-confirm callback — proxy.ts bunu
// KASITLI rewrite etmiyor, hangi tenant domaininde tetiklenirse tetiklensin
// bu route çalışır. Google OAuth ile giriş sonrası buraya düşülüyor;
// Host header'dan hangi salonda olduğumuzu bulup müşteriyi o salona
// otomatik join ediyoruz.
//
// "Sonraki sayfa" bilgisi query string DEĞİL, path segment'i olarak taşınıyor
// (örn. /auth/callback/panel) — Supabase Auth'un yönlendirme allow-list'i
// dinamik query string'leri desteklemiyor (path wildcard'ları "**" ile
// eşleşse bile üzerine eklenen ?next=... farklı bir URL sayılıp reddediliyor,
// GoTrue SITE_URL'e düşüyor). Path segment'i resmi olarak desteklenen,
// güvenilir wildcard mekanizması.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ next?: string[] }> },
) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const { next } = await params;
  const nextPath = next?.length ? `/${next.join("/")}` : null;

  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  if (nextPath) {
    return NextResponse.redirect(`${origin}${nextPath}`);
  }

  const host = request.headers.get("host") ?? "";
  const tenant = await resolveTenantFromDb(host);

  if (tenant) {
    await joinSalonAsCustomer(tenant.slug);
    return NextResponse.redirect(`${origin}/hesabim`);
  }

  return NextResponse.redirect(origin);
}
