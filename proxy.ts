import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolveTenantFromDb, resolveTenantFromEdgeConfig } from "@/lib/tenant/resolve";

// Host header'dan hangi salona ait olduğunu bulur ve /[tenant]/...'a
// rewrite eder. Host bilinen bir salon domaini değilse (platform ana
// domaini dahil) istek olduğu gibi geçer — normal app/ route'ları çalışır.
//
// /auth/callback KASITLI olarak rewrite edilmiyor — bu ortak (tenant-agnostic)
// bir route, hangi tenant domaininde tetiklenirse tetiklensin aynı
// app/auth/callback/route.ts çalışmalı (o da kendi içinde Host'a bakıp
// hangi salona müşteri join edeceğine karar veriyor).
export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/auth/")) {
    return NextResponse.next();
  }

  // Server Action redirect'lerinde Next hedef sayfayı dahili olarak
  // __NEXT_PRIVATE_ORIGIN'e (next dev/start'ta localhost:3000) fetch ediyor;
  // fetch Host header'ını ezdiği için salon alt alan adı sadece
  // x-forwarded-host'ta kalıyor. Vercel'de de bu header gerçek host'tur.
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  const fromEdgeConfig = await resolveTenantFromEdgeConfig(host);
  const tenant = fromEdgeConfig ?? (await resolveTenantFromDb(host));

  if (!tenant) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = `/${tenant.slug}${url.pathname}`;

  const response = NextResponse.rewrite(url);
  response.headers.set("x-tenant-slug", tenant.slug);
  response.headers.set("x-tenant-id", tenant.id);
  response.headers.set("x-tenant-source", fromEdgeConfig ? "edge-config" : "postgres");
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
