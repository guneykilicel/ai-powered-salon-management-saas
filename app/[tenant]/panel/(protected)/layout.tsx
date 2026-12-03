import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { decodeAccessTokenClaims } from "@/lib/supabase/jwt";
import { getPlatformSubdomainUrl } from "@/lib/tenant/subdomain";
import { WheelMark } from "@/components/ui/wheel-mark";
import { PanelNav } from "@/components/panel/panel-nav";
import { PanelSignOut } from "@/components/panel/panel-sign-out";
import { KartelaStripe } from "@/components/brand/kartela";
import { getPanelAccess } from "@/lib/panel/tablet-mode";
import { TabletModeControl } from "@/components/panel/tablet-mode-control";

const headerButton =
  "flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary";

export default async function ProtectedPanelLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const supabase = await createClient();

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect("/panel/giris");
  }

  // Salon admin, kendi salonu 'trial' durumunda bile yönetebilmeli — bu yüzden
  // public (status='active' filtreli) client değil, oturumlu client kullanılıyor;
  // salons_admin_all RLS politikası admin_salon_ids/is_platform_admin claim'ine
  // göre erişimi zaten kısıtlıyor.
  const { data: salon } = await supabase
    .from("salons")
    .select("id, name")
    .eq("slug", tenant)
    .maybeSingle();

  if (!salon) {
    redirect("/panel/giris");
  }

  const claims = decodeAccessTokenClaims(session.access_token);
  const isPlatformAdmin = claims.app_metadata?.is_platform_admin === true;
  const isSalonAdmin =
    claims.app_metadata?.admin_salon_ids?.includes(salon.id) ?? false;

  if (!isPlatformAdmin && !isSalonAdmin) {
    redirect("/panel/giris");
  }

  // Özel domain her zaman salon_domains'teki gerçek (doğrulanmış) değerden
  // gelmeli — o, müşterinin kendi satın aldığı bir host. Platform subdomain'i
  // ise DB'ye bakılmadan slug + ÇALIŞAN ORTAMIN NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN'i
  // ile üretiliyor: salon_domains'teki satır başka bir ortamda (ör. yerel
  // geliştirme) oluşturulmuş olabilir ve o ortamın root domain'ini taşıyabilir.
  const { data: domains } = await supabase
    .from("salon_domains")
    .select("domain, domain_type, verification_status, ssl_status")
    .eq("salon_id", salon.id);
  const liveCustomDomain = domains?.find(
    (d) =>
      d.domain_type === "custom" &&
      d.verification_status === "verified" &&
      d.ssl_status === "issued",
  );
  const rootDomain =
    process.env.NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN ?? "localhost:3000";
  const protocol = rootDomain.startsWith("localhost") ? "http" : "https";
  const siteUrl = liveCustomDomain
    ? `${protocol}://${liveCustomDomain.domain}`
    : getPlatformSubdomainUrl(tenant);

  const access = await getPanelAccess(salon.id);

  // Okunmamış AI haftalık reklam raporları → "Reklam" menüsünde rozet
  const { count: unreadReports } = access.ownerUnlocked
    ? await supabase
        .from("ai_conversations")
        .select("id", { count: "exact", head: true })
        .eq("salon_id", salon.id)
        .eq("unread", true)
    : { count: 0 };
  const { data: security } = await supabase
    .from("salon_security")
    .select("owner_pin_hash")
    .eq("salon_id", salon.id)
    .maybeSingle();

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-background font-body">
      <header className="sticky top-0 z-10 border-b border-border bg-card/90 backdrop-blur-sm">
        <KartelaStripe />
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-3 pt-3">
            <Link href="/panel" className="flex min-w-0 items-center gap-2.5">
              <WheelMark className="size-6 shrink-0 text-primary" />
              <span className="truncate font-heading text-xl font-semibold tracking-tight">
                {salon.name}
              </span>
              {access.tabletMode ? (
                <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  Tablet
                </span>
              ) : null}
            </Link>
            <div className="flex shrink-0 items-center gap-2">
              <a
                href={siteUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Siteni görüntüle"
                className={headerButton}
              >
                <ExternalLink className="size-4" />
                <span className="hidden sm:inline">Siteni Görüntüle</span>
              </a>
              <TabletModeControl
                slug={tenant}
                tabletMode={access.tabletMode}
                hasPin={Boolean(security?.owner_pin_hash)}
                buttonClassName={headerButton}
              />
              {/* Kilitli tablette çıkış gizli: çalışan oturumu kapatırsa tekrar
                  girmek için sahibin şifresi gerekir. */}
              {access.ownerUnlocked ? <PanelSignOut className={headerButton} /> : null}
            </div>
          </div>
          <PanelNav ownerUnlocked={access.ownerUnlocked} badges={{ "/panel/reklam": unreadReports ?? 0 }} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
