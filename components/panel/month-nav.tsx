import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthLabel, shiftMonth } from "@/lib/reports/revenue";

// Ay seçici (‹ Ekim 2026 ›) — raporlarda ve giderlerde geçmiş aylara gitmek için.
export function MonthNav({ basePath, month, current }: { basePath: string; month: string; current: string }) {
  const href = (m: string) => `${basePath}?ay=${m}`;
  return (
    <div className="flex items-center gap-1">
      <Link href={href(shiftMonth(month, -1))} aria-label="Önceki ay" className="flex size-10 items-center justify-center rounded-lg border border-border">
        <ChevronLeft className="size-5" />
      </Link>
      <span className="min-w-36 text-center font-heading text-lg font-semibold capitalize">{monthLabel(month)}</span>
      <Link
        href={href(shiftMonth(month, 1))}
        aria-label="Sonraki ay"
        aria-disabled={month >= current}
        className={`flex size-10 items-center justify-center rounded-lg border border-border ${month >= current ? "pointer-events-none opacity-40" : ""}`}
      >
        <ChevronRight className="size-5" />
      </Link>
      {month !== current ? (
        <Link href={href(current)} className="ml-1 rounded-lg border border-border px-3 py-2 text-sm">
          Bu ay
        </Link>
      ) : null}
    </div>
  );
}
