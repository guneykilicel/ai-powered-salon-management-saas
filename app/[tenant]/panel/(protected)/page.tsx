import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CalendarClock, Globe, LayoutGrid, Megaphone, Wallet } from "lucide-react";
import { getPanelSalon } from "@/lib/panel/salon";
import { getPanelAccess } from "@/lib/panel/tablet-mode";

// "Panel" günlük kullanılan ekran — öne çıkan geniş kart; diğerleri ayar ve
// yönetim yerleri, ikincil.
const SECTIONS = [
  {
    href: "/panel/randevu",
    label: "Randevu",
    icon: CalendarClock,
    description: "Çalışma saatleri, online randevu, işlemler ve fiyatları.",
  },
  {
    href: "/panel/yonetim",
    label: "Yönetim",
    icon: Wallet,
    description: "Gelir, giderler, kâr, raporlar ve çalışanlar.",
  },
  {
    href: "/panel/reklam",
    label: "Reklam",
    icon: Megaphone,
    description: "Facebook ve Instagram reklamlarınız, yapay zeka asistanıyla.",
  },
  {
    href: "/panel/site",
    label: "Site",
    icon: Globe,
    description: "Sitenizin içeriği, vitrin hizmetleri, çark ve alan adı.",
  },
];

export default async function PanelDashboard({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const salon = await getPanelSalon(tenant);
  const access = await getPanelAccess(salon.id);

  // Kilitli tablette ana sayfa yerine doğrudan günlük ekran açılır.
  if (!access.ownerUnlocked) redirect("/panel/gunluk");

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Genel Bakış</h1>

      <Link
        href="/panel/gunluk"
        className="group flex flex-col gap-6 rounded-2xl bg-deep p-6 text-cream transition-transform hover:-translate-y-0.5 sm:flex-row sm:items-end sm:justify-between sm:p-8"
      >
        <div className="space-y-2">
          <LayoutGrid className="size-7 text-sage" />
          <p className="font-heading text-3xl font-semibold tracking-tight">Panel</p>
          <p className="max-w-md text-cream/80">
            Bugünkü müşteriler, işlem girişi, kasa ve randevular — dükkândaki tablette açık kalacak ekran.
          </p>
        </div>
        <span className="flex items-center gap-2 self-start rounded-full bg-cream px-5 py-2.5 font-medium text-deep sm:self-auto">
          Aç <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </Link>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SECTIONS.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="group flex flex-col rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/40"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-flame">
              <s.icon className="size-5" />
            </span>
            <p className="mt-4 font-heading text-xl font-semibold">{s.label}</p>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">{s.description}</p>
            <ArrowRight className="mt-4 size-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
          </Link>
        ))}
      </div>
    </div>
  );
}
