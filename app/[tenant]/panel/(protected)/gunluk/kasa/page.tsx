import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { formatTL } from "@/lib/money";
import { formatTime, localDay, zonedDayRange } from "@/lib/time";
import { visitTotals } from "@/lib/pos/totals";

const METHOD_LABEL: Record<string, string> = { cash: "Nakit", card: "Kart", transfer: "Havale" };

export default async function KasaPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ paid?: string }>;
}) {
  const { tenant } = await params;
  const { paid } = await searchParams;
  const salon = await getPanelSalon(tenant);
  const supabase = await createClient();
  const [dayStart, dayEnd] = zonedDayRange(localDay(new Date(), salon.timezone), salon.timezone);

  const [{ data: openVisits }, { data: paidToday }] = await Promise.all([
    supabase
      .from("visits")
      .select("id, opened_at, clients(full_name), visit_items(system_price, staff_price)")
      .eq("salon_id", salon.id)
      .eq("status", "open")
      .order("opened_at"),
    supabase
      .from("visits")
      .select("id, paid_at, paid_total, clients(full_name), payments(method, amount)")
      .eq("salon_id", salon.id)
      .eq("status", "paid")
      .gte("paid_at", dayStart)
      .lt("paid_at", dayEnd)
      .order("paid_at", { ascending: false }),
  ]);

  const justPaid = paid ? paidToday?.find((v) => v.id === paid) : undefined;

  return (
    <div className="space-y-10">
      {justPaid ? (
        <p className="flex items-center gap-2 rounded-xl bg-primary/10 px-4 py-3 font-medium text-primary">
          <CheckCircle2 className="size-5" />
          {justPaid.clients?.full_name} — {formatTL(justPaid.paid_total)} ödeme alındı.
        </p>
      ) : null}

      <section className="space-y-3">
        <h2 className="font-heading text-xl font-semibold">Ödeme Bekleyenler</h2>
        {!openVisits?.length ? (
          <p className="text-sm text-muted-foreground">Ödeme bekleyen müşteri yok.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {openVisits.map((v) => {
              const t = visitTotals(v.visit_items);
              return (
                <Link
                  key={v.id}
                  href={`/panel/gunluk/kasa/${v.id}`}
                  className="flex min-h-24 flex-col justify-center rounded-2xl border border-border bg-card px-5 py-4 transition-colors hover:border-primary/50"
                >
                  <span className="text-xl font-semibold">{v.clients?.full_name}</span>
                  <span className="mt-1 text-sm text-muted-foreground">
                    {formatTime(v.opened_at, salon.timezone)} · {v.visit_items.length} işlem ·{" "}
                    <strong className="text-foreground">{formatTL(t.staffTotal)}</strong>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {paidToday?.length ? (
        <section className="space-y-3">
          <h2 className="font-heading text-xl font-semibold">Bugün Tamamlananlar</h2>
          <ul className="divide-y divide-border rounded-2xl border border-border">
            {paidToday.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
                <Link href={`/panel/gunluk/adisyon/${v.id}`} className="font-medium hover:underline">
                  {v.clients?.full_name}
                </Link>
                <span className="text-sm text-muted-foreground">
                  {v.paid_at ? formatTime(v.paid_at, salon.timezone) : ""} ·{" "}
                  {v.payments.map((p) => METHOD_LABEL[p.method]).join(" + ") || "—"} ·{" "}
                  <strong className="text-foreground">{formatTL(v.paid_total)}</strong>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
