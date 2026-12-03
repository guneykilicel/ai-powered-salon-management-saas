import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { loadPaidVisits } from "@/lib/reports/load";
import { EXPENSE_CATEGORIES, loadMonthExpenses } from "@/lib/reports/expenses";
import { dailyRevenue, isValidMonth, monthDays, remainingOpenDays, revenueStats } from "@/lib/reports/revenue";
import { parseWorkingHours } from "@/lib/booking/working-hours";
import { formatTL } from "@/lib/money";
import { localDay } from "@/lib/time";
import { MonthNav } from "@/components/panel/month-nav";

function Tile({ label, value, sub, strong }: { label: string; value: string; sub?: string; strong?: boolean }) {
  return (
    <div className={`rounded-xl border p-5 ${strong ? "border-primary/40 bg-primary/5" : "border-border bg-card"}`}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums">{value}</p>
      {sub ? <p className="mt-1 text-xs text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

export default async function YonetimOzetPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ ay?: string }>;
}) {
  const { tenant } = await params;
  const { ay } = await searchParams;
  const salon = await getPanelSalon(tenant);
  const supabase = await createClient();
  const today = localDay(new Date(), salon.timezone);
  const current = today.slice(0, 7);
  const month = isValidMonth(ay) && ay <= current ? ay : current;
  const isCurrent = month === current;

  const [visits, { expenses, total: expenseTotal }, { data: settings }, { data: closed }] = await Promise.all([
    loadPaidVisits(supabase, salon.id, month, salon.timezone),
    loadMonthExpenses(supabase, salon.id, month, isCurrent),
    supabase.from("booking_settings").select("working_hours").eq("salon_id", salon.id).maybeSingle(),
    supabase
      .from("closed_dates")
      .select("date")
      .eq("salon_id", salon.id)
      .is("employee_id", null)
      .gte("date", `${month}-01`)
      .lte("date", monthDays(month).at(-1)!),
  ]);

  const stats = revenueStats(dailyRevenue(visits, month, salon.timezone));
  const income = stats.total;
  const remainingNeed = Math.round((expenseTotal - income) * 100) / 100;
  const profit = Math.round((income - expenseTotal) * 100) / 100;

  const openDaysLeft = isCurrent
    ? remainingOpenDays(month, today, parseWorkingHours(settings?.working_hours), (closed ?? []).map((c) => c.date))
    : 0;
  const forecast = (perDay: number) => Math.round((income + perDay * openDaysLeft) * 100) / 100;

  const byCategory = EXPENSE_CATEGORIES.map((c) => ({
    ...c,
    total: expenses.filter((e) => e.category === c.key).reduce((s, e) => s + e.amount, 0),
  })).filter((c) => c.total > 0);

  return (
    <div className="space-y-8">
      <MonthNav basePath="/panel/yonetim" month={month} current={current} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Aylık gider (gereken para)" value={formatTL(expenseTotal)} sub={`${expenses.length} kalem`} />
        <Tile label="Gelen para" value={formatTL(income)} sub={`${visits.length} ödeme`} />
        {remainingNeed > 0 ? (
          <Tile label="Gidere kalan" value={formatTL(remainingNeed)} sub="gider − gelen" strong />
        ) : (
          <div className="rounded-xl border border-primary/40 bg-primary/5 p-5">
            <p className="text-sm text-muted-foreground">Gidere kalan</p>
            <p className="mt-1 flex items-center gap-2 text-xl font-semibold text-primary">
              <CheckCircle2 className="size-5" /> Giderler karşılandı
            </p>
          </div>
        )}
        <Tile
          label={profit >= 0 ? "Kâr" : "Zarar"}
          value={formatTL(Math.abs(profit))}
          sub="gelen − gider"
          strong={profit > 0}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Tile label="Günlük ortalama" value={formatTL(stats.avg)} sub={`${stats.activeDays} gelirli gün`} />
        <Tile label="En düşük gün" value={stats.min ? formatTL(stats.min.total) : "—"} />
        <Tile label="En yüksek gün" value={stats.max ? formatTL(stats.max.total) : "—"} />
      </div>

      {isCurrent && stats.activeDays > 0 ? (
        <section className="space-y-3 rounded-xl border border-border p-5">
          <h2 className="font-heading text-lg font-medium">Ay sonu tahmini</h2>
          <p className="text-sm text-muted-foreground">
            Ayın kalan {openDaysLeft} açık gününde bugüne kadarki günlük gelir
            seviyesi sürerse:
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="py-1 text-left font-medium">Senaryo</th>
                  <th className="py-1 text-right font-medium">Ay sonu gelir</th>
                  <th className="py-1 text-right font-medium">Kâr / zarar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {[
                  { label: "Kötü (en düşük gün gibi)", perDay: stats.min?.total ?? 0 },
                  { label: "Ortalama", perDay: stats.avg },
                  { label: "İyi (en yüksek gün gibi)", perDay: stats.max?.total ?? 0 },
                ].map((s) => {
                  const f = forecast(s.perDay);
                  const p = Math.round((f - expenseTotal) * 100) / 100;
                  return (
                    <tr key={s.label}>
                      <td className="py-2">{s.label}</td>
                      <td className="py-2 text-right tabular-nums">{formatTL(f)}</td>
                      <td className={`py-2 text-right font-medium tabular-nums ${p < 0 ? "text-destructive" : ""}`}>
                        {p < 0 ? "−" : "+"}
                        {formatTL(Math.abs(p))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <section className="space-y-2">
        <div className="flex items-baseline justify-between">
          <h2 className="font-heading text-lg font-medium">Giderler</h2>
          <Link href={`/panel/yonetim/giderler?ay=${month}`} className="text-sm text-primary underline underline-offset-4">
            Düzenle
          </Link>
        </div>
        {!byCategory.length ? (
          <p className="text-sm text-muted-foreground">Bu ay için gider girilmemiş.</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {byCategory.map((c) => (
              <li key={c.key} className="flex justify-between px-4 py-2.5 text-sm">
                <span>{c.label}</span>
                <span className="tabular-nums">{formatTL(c.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
