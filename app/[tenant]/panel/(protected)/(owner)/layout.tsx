import { redirect } from "next/navigation";
import { getPanelSalon } from "@/lib/panel/salon";
import { getPanelAccess } from "@/lib/panel/tablet-mode";

// Site, Randevu ayarları ve Yönetim yalnızca salon sahibine açık. Cihaz
// tablet modundaysa (dükkândaki ortak tablet) sahip PIN'i ile geçici kilit
// açılmadan bu sayfalara girilemez.
export default async function OwnerLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const salon = await getPanelSalon(tenant);
  const access = await getPanelAccess(salon.id);

  if (!access.ownerUnlocked) redirect("/panel/kilit");

  return children;
}
