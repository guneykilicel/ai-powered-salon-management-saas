"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarClock, Globe, House, LayoutGrid, Megaphone, Wallet, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type NavLink = { href: string; label: string; icon: LucideIcon; prefixes: string[] };

// Sıra ana sayfadaki kartlarla aynı.
const OWNER_LINKS: NavLink[] = [
  { href: "/panel", label: "Genel Bakış", icon: House, prefixes: [] },
  { href: "/panel/gunluk", label: "Panel", icon: LayoutGrid, prefixes: ["/panel/gunluk"] },
  { href: "/panel/randevu", label: "Randevu", icon: CalendarClock, prefixes: ["/panel/randevu"] },
  { href: "/panel/yonetim", label: "Yönetim", icon: Wallet, prefixes: ["/panel/yonetim"] },
  { href: "/panel/reklam", label: "Reklam", icon: Megaphone, prefixes: ["/panel/reklam"] },
  {
    href: "/panel/site",
    label: "Site",
    icon: Globe,
    prefixes: ["/panel/site", "/panel/icerik", "/panel/hizmetler", "/panel/cark", "/panel/domain"],
  },
];

const TABLET_LINKS: NavLink[] = [OWNER_LINKS[1]];

export function PanelNav({
  ownerUnlocked,
  badges = {},
}: {
  ownerUnlocked: boolean;
  // Menü bağlantısı başına okunmamış sayısı (ör. yeni haftalık reklam raporu)
  badges?: Record<string, number>;
}) {
  const pathname = usePathname();
  const links = ownerUnlocked ? OWNER_LINKS : TABLET_LINKS;

  return (
    <nav className="-mb-px flex gap-1 overflow-x-auto">
      {links.map((link) => {
        const isActive =
          link.prefixes.length === 0
            ? pathname === link.href
            : link.prefixes.some((p) => pathname.startsWith(p));

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors",
              isActive
                ? "border-flame text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <link.icon className="size-4" />
            {link.label}
            {badges[link.href] ? (
              <span
                aria-label={`${badges[link.href]} yeni`}
                className="flex min-w-4 items-center justify-center rounded-full bg-flame px-1 text-[10px] font-semibold leading-4 text-white"
              >
                {badges[link.href]}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
