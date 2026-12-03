"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// Bir panel bölümünün (Site, Randevu, Panel, Yönetim) alt sekmeleri.
// İlk sekme bölümün kök yolu: sadece tam eşleşmede aktif sayılır.
export function SectionTabs({ tabs }: { tabs: { href: string; label: string }[] }) {
  const pathname = usePathname();

  return (
    <div className="mb-8 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-secondary/60 p-1">
      {tabs.map((tab, i) => {
        const isActive =
          i === 0 ? pathname === tab.href : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
