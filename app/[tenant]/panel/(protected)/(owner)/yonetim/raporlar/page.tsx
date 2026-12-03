import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { loadPaidVisits } from "@/lib/reports/load";
import { dailyRevenue, discountReport, isValidMonth, revenueStats } from "@/lib/reports/revenue";
import { formatTL } from "@/lib/money";
import { formatTime, localDay } from "@/lib/time";
import { MonthNav } from "@/components/panel/month-nav";
import { DailyBarChart } from "@/components/panel/charts/daily-bar-chart";

const METHOD_LABEL: Record<string, string> = { cash: "Nakit", card: "Kart", transfer: "Havale" };

function dayText(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "short", timeZone: "UTC" });
}

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {sub ? <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

export default async function RaporlarPage({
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

  const visits = await loadPaidVisits(supabase, salon.id, month, salon.timezone);
  const daily = dailyRevenue(visits, month, salon.timezone);
  const stats = revenueStats(daily);
  const discounts = discountReport(visits);

  const byMethod = new Map<string, number>();
  for (const v of visits) for (const p of v.payments) byMethod.set(p.method, (byMethod.get(p.method) ?? 0) + p.amount);

  const byEmployee = new Map<string, { name: string; total: number; count: number }>();
  for (const v of visits)
    for (const i of v.items) {
      const key = i.employee_id ?? "—";
      const e = byEmployee.get(key) ?? { name: i.employee_name ?? "Bilinmiyor", total: 0, count: 0 };
      e.total += i.staff_price as number;
      e.count += 1;
      byEmployee.set(key, e);
    }

  return (
    <div className="space-y-10">
      <MonthNav basePath="/panel/yonetim/raporlar" month={month} current={current} />

      <section className="space-y-4">
        <h2 className="font-heading text-xl font-semibold">Gelir</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Tile label="Aylık toplam" value={formatTL(stats.total)} sub={`${visits.length} ödeme · ${stats.activeDays} gün`} />
          <Tile label="Günlük ortalama" value={formatTL(stats.avg)} sub="gelir olan günlerde" />
          <Tile label="En yüksek gün" value={stats.max ? formatTL(stats.max.total) : "—"} sub={stats.max ? dayText(stats.max.day) : undefined} />
          <Tile label="En düşük gün" value={stats.min ? formatTL(stats.min.total) : "—"} sub={stats.min ? dayText(stats.min.day) : undefined} />
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <p className="mb-2 text-sm font-medium">Günlük gelir</p>
          <DailyBarChart
            data={daily}
            avg={stats.avg}
            today={today}
          />
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer text-muted-foreground">Tablo olarak göster</summary>
            <table className="mt-2 w-full max-w-sm">
              <tbody className="divide-y divide-border">
                {daily
                  .filter((d) => d.total > 0)
                  .map((d) => (
                    <tr key={d.day}>
                      <td className="py-1">{dayText(d.day)}</td>
                      <td className="py-1 text-right tabular-nums">{formatTL(d.total)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </details>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-border p-4">
            <p className="mb-2 text-sm font-medium">Ödeme yöntemine göre</p>
            {!byMethod.size ? <p className="text-sm text-muted-foreground">Ödeme yok.</p> : null}
            <ul className="space-y-1 text-sm">
              {[...byMethod].map(([m, total]) => (
                <li key={m} className="flex justify-between">
                  <span>{METHOD_LABEL[m] ?? m}</span>
                  <span className="tabular-nums">{formatTL(total)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-border p-4">
            <p className="mb-2 text-sm font-medium">Çalışana göre (çalışan fiyatıyla)</p>
            {!byEmployee.size ? <p className="text-sm text-muted-foreground">İşlem yok.</p> : null}
            <ul className="space-y-1 text-sm">
              {[...byEmployee.values()]
                .sort((a, b) => b.total - a.total)
                .map((e) => (
                  <li key={e.name} className="flex justify-between">
                    <span>
                      {e.name} <span className="text-muted-foreground">· {e.count} işlem</span>
                    </span>
                    <span className="tabular-nums">{formatTL(e.total)}</span>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-xl font-semibold">İndirim Raporu</h2>
        <p className="max-w-3xl text-sm text-muted-foreground">
          <strong>Sistem fiyatı</strong>: işlemlerin tanımlı fiyatı (tanımsızsa çalışanın
          girdiği fiyat). <strong>Çalışan fiyatı</strong>: çalışanın girdiği fiyat.
          <strong> Kasa</strong>: kasada alınan tutar.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Tile label="Çalışan indirimi" value={formatTL(discounts.totals.staffDiscount)} sub="sistem − çalışan fiyatı" />
          <Tile label="Kasa indirimi" value={formatTL(discounts.totals.kasaDiscount)} sub="çalışan fiyatı − kasa" />
          <Tile
            label="Toplam indirim (sistem fiyatına göre)"
            value={formatTL(discounts.totals.totalDiscount)}
            sub={`${discounts.totals.discountedVisits} indirimli adisyon`}
          />
        </div>

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted-foreground">
              <tr className="border-b border-border">
                <th className="p-3 font-medium">Tarih</th>
                <th className="p-3 font-medium">Müşteri</th>
                <th className="p-3 text-right font-medium">Sistem</th>
                <th className="p-3 text-right font-medium">Çalışan</th>
                <th className="p-3 text-right font-medium">Kasa</th>
                <th className="p-3 text-right font-medium">Çalışan ind.</th>
                <th className="p-3 text-right font-medium">Kasa ind.</th>
                <th className="p-3 text-right font-medium">Toplam ind.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {!discounts.rows.length ? (
                <tr>
                  <td colSpan={8} className="p-4 text-muted-foreground">
                    Bu ay kapanmış adisyon yok.
                  </td>
                </tr>
              ) : null}
              {discounts.rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="p-3 whitespace-nowrap">
                    {new Date(r.paid_at).toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: salon.timezone })}{" "}
                    <span className="text-muted-foreground">{formatTime(r.paid_at, salon.timezone)}</span>
                  </td>
                  <td className="p-3">
                    <details>
                      <summary className="cursor-pointer font-medium">{r.client_name}</summary>
                      <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                        {r.items.map((i, idx) => (
                          <li key={idx}>
                            {i.service_name} · {i.employee_name ?? "—"} · sistem {formatTL(i.system_price)} → {formatTL(i.staff_price)}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </td>
                  <td className="p-3 text-right tabular-nums">{formatTL(r.listTotal)}</td>
                  <td className="p-3 text-right tabular-nums">{formatTL(r.staffTotal)}</td>
                  <td className="p-3 text-right tabular-nums">{formatTL(r.paid)}</td>
                  <td className="p-3 text-right tabular-nums">{r.staffDiscount ? formatTL(r.staffDiscount) : "—"}</td>
                  <td className="p-3 text-right tabular-nums">{r.kasaDiscount ? formatTL(r.kasaDiscount) : "—"}</td>
                  <td className="p-3 text-right font-medium tabular-nums">{r.totalDiscount ? formatTL(r.totalDiscount) : "—"}</td>
                </tr>
              ))}
            </tbody>
            {discounts.rows.length ? (
              <tfoot>
                <tr className="border-t border-border font-semibold">
                  <td className="p-3" colSpan={2}>
                    Ay toplamı
                  </td>
                  <td className="p-3 text-right tabular-nums">{formatTL(discounts.totals.listTotal)}</td>
                  <td className="p-3 text-right tabular-nums">{formatTL(discounts.totals.staffTotal)}</td>
                  <td className="p-3 text-right tabular-nums">{formatTL(discounts.totals.paid)}</td>
                  <td className="p-3 text-right tabular-nums">{formatTL(discounts.totals.staffDiscount)}</td>
                  <td className="p-3 text-right tabular-nums">{formatTL(discounts.totals.kasaDiscount)}</td>
                  <td className="p-3 text-right tabular-nums">{formatTL(discounts.totals.totalDiscount)}</td>
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
      </section>
    </div>
  );
}
