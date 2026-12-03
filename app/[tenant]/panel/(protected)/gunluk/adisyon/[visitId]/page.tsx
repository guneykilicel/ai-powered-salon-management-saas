import Link from "next/link";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { cancelVisit, deleteVisitItem, updateVisitItemPrice } from "@/lib/panel/pos-actions";
import { formatTL } from "@/lib/money";
import { formatTrPhone } from "@/lib/phone";
import { formatTime } from "@/lib/time";
import { visitTotals } from "@/lib/pos/totals";
import { AddItemPanel } from "@/components/pos/add-item-panel";
import { SubmitButton } from "@/components/ui/submit-button";

export default async function AdisyonPage({
  params,
}: {
  params: Promise<{ tenant: string; visitId: string }>;
}) {
  const { tenant, visitId } = await params;
  const salon = await getPanelSalon(tenant);
  const supabase = await createClient();

  const [{ data: visit }, { data: services }, { data: employees }] = await Promise.all([
    supabase
      .from("visits")
      .select(
        "id, status, opened_at, clients(full_name, phone), visit_items(id, service_name, system_price, staff_price, created_at, employees(full_name, color))",
      )
      .eq("id", visitId)
      .eq("salon_id", salon.id)
      .maybeSingle(),
    supabase
      .from("service_catalog")
      .select("id, name, default_price")
      .eq("salon_id", salon.id)
      .eq("is_active", true)
      .order("sort_order"),
    supabase
      .from("employees")
      .select("id, full_name, color, pin_hash")
      .eq("salon_id", salon.id)
      .eq("is_active", true)
      .order("sort_order"),
  ]);

  if (!visit) notFound();
  const items = [...visit.visit_items].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const totals = visitTotals(items);
  const isOpen = visit.status === "open";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{visit.clients?.full_name}</h1>
          <p className="text-muted-foreground">
            {visit.clients?.phone ? `${formatTrPhone(visit.clients.phone)} · ` : ""}
            Geliş {formatTime(visit.opened_at, salon.timezone)}
            {!isOpen ? ` · ${visit.status === "paid" ? "Ödendi" : "İptal"}` : ""}
          </p>
        </div>
        {isOpen && items.length ? (
          <Link
            href={`/panel/gunluk/kasa/${visit.id}`}
            className="flex h-12 items-center rounded-xl bg-primary px-6 text-lg font-medium text-primary-foreground"
          >
            Kasaya geç · {formatTL(totals.staffTotal)}
          </Link>
        ) : null}
      </div>

      <div className="divide-y divide-border rounded-2xl border border-border">
        {!items.length ? (
          <p className="p-5 text-muted-foreground">Henüz işlem eklenmedi.</p>
        ) : null}
        {items.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center gap-3 p-4">
            <span
              className="h-10 w-1.5 shrink-0 rounded-full"
              style={{ background: item.employees?.color ?? "var(--border)" }}
            />
            <div className="min-w-0 flex-1">
              <p className="text-lg font-medium">{item.service_name}</p>
              <p className="text-sm text-muted-foreground">
                {item.employees?.full_name ?? "—"}
                {item.system_price !== null ? ` · Sistem: ${formatTL(item.system_price)}` : ""}
              </p>
            </div>
            {isOpen ? (
              <>
                <form action={updateVisitItemPrice.bind(null, tenant, item.id)} className="flex gap-1.5">
                  <input
                    name="staff_price"
                    defaultValue={item.staff_price}
                    inputMode="decimal"
                    aria-label="Fiyat"
                    className="h-11 w-28 rounded-lg border border-border bg-background px-3 text-right text-lg"
                  />
                  <SubmitButton className="h-11 cursor-pointer rounded-lg border border-border px-3 text-sm font-medium">
                    Güncelle
                  </SubmitButton>
                </form>
                <form action={deleteVisitItem.bind(null, tenant, item.id)}>
                  <SubmitButton
                    aria-label="İşlemi sil"
                    className="flex size-11 cursor-pointer items-center justify-center rounded-lg text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="size-5" />
                  </SubmitButton>
                </form>
              </>
            ) : (
              <span className="text-lg font-medium">{formatTL(item.staff_price)}</span>
            )}
          </div>
        ))}
        {items.length ? (
          <div className="flex items-center justify-between p-4 text-lg">
            <span className="text-muted-foreground">
              {totals.hasSystemPrice ? `Sistem toplamı ${formatTL(totals.systemTotal)}` : ""}
            </span>
            <span className="font-semibold">Toplam {formatTL(totals.staffTotal)}</span>
          </div>
        ) : null}
      </div>

      {isOpen ? (
        <>
          <AddItemPanel
            slug={tenant}
            visitId={visit.id}
            services={(services ?? []).map((s) => ({ ...s, default_price: s.default_price === null ? null : Number(s.default_price) }))}
            employees={(employees ?? []).map((e) => ({
              id: e.id,
              full_name: e.full_name,
              color: e.color,
              has_pin: Boolean(e.pin_hash),
            }))}
          />

          <details className="text-sm text-muted-foreground">
            <summary className="cursor-pointer">Adisyonu iptal et</summary>
            <form action={cancelVisit.bind(null, tenant, visit.id)} className="mt-2">
              <SubmitButton className="cursor-pointer rounded-lg bg-destructive/10 px-4 py-2 font-medium text-destructive">
                Evet, bu adisyonu iptal et
              </SubmitButton>
            </form>
          </details>
        </>
      ) : null}
    </div>
  );
}
