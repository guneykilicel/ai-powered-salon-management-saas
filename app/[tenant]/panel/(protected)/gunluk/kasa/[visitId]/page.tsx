import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { payVisit } from "@/lib/panel/pos-actions";
import { formatTL } from "@/lib/money";
import { formatTrPhone } from "@/lib/phone";
import { visitTotals } from "@/lib/pos/totals";
import { PaymentForm } from "@/components/pos/payment-form";
import { ActionToast } from "@/components/panel/action-toast";

export default async function KasaOdemePage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string; visitId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { tenant, visitId } = await params;
  const { error } = await searchParams;
  const salon = await getPanelSalon(tenant);
  const supabase = await createClient();

  const { data: visit } = await supabase
    .from("visits")
    .select("id, status, clients(full_name, phone), visit_items(id, service_name, system_price, staff_price, created_at, employees(full_name))")
    .eq("id", visitId)
    .eq("salon_id", salon.id)
    .maybeSingle();

  if (!visit) notFound();
  if (visit.status !== "open") redirect(`/panel/gunluk/adisyon/${visit.id}`);

  const items = [...visit.visit_items].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const totals = visitTotals(items);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{visit.clients?.full_name}</h1>
          {visit.clients?.phone ? (
            <p className="text-muted-foreground">{formatTrPhone(visit.clients.phone)}</p>
          ) : null}
        </div>

        <div className="overflow-x-auto rounded-2xl border border-border">
          <table className="w-full text-left">
            <thead className="text-xs uppercase tracking-wide text-muted-foreground">
              <tr className="border-b border-border">
                <th className="p-3 font-medium">İşlem</th>
                <th className="p-3 font-medium">Çalışan</th>
                <th className="p-3 text-right font-medium">Sistem</th>
                <th className="p-3 text-right font-medium">Fiyat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="p-3 text-lg font-medium">{item.service_name}</td>
                  <td className="p-3 text-muted-foreground">{item.employees?.full_name ?? "—"}</td>
                  <td className="p-3 text-right text-muted-foreground">{formatTL(item.system_price)}</td>
                  <td className="p-3 text-right text-lg">{formatTL(item.staff_price)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border text-lg">
                <td className="p-3 font-semibold" colSpan={2}>
                  Toplam
                </td>
                <td className="p-3 text-right text-muted-foreground">
                  {totals.hasSystemPrice ? formatTL(totals.systemTotal) : "—"}
                </td>
                <td className="p-3 text-right text-2xl font-semibold">{formatTL(totals.staffTotal)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <Link href={`/panel/gunluk/adisyon/${visit.id}`} className="inline-block text-sm text-muted-foreground underline underline-offset-4">
          İşlem ekle / fiyat düzelt
        </Link>
      </div>

      <div className="space-y-4 rounded-2xl border border-border p-5 lg:self-start">
        <h2 className="font-heading text-xl font-semibold">Ödeme</h2>
        <Suspense fallback={null}>
          <ActionToast errorMessage={error} />
        </Suspense>
        {items.length ? (
          <PaymentForm action={payVisit.bind(null, tenant, visit.id)} staffTotal={totals.staffTotal} />
        ) : (
          <p className="text-sm text-muted-foreground">Adisyonda işlem yok — önce işlem ekleyin.</p>
        )}
      </div>
    </div>
  );
}
