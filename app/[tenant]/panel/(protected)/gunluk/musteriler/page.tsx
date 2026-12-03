import { Suspense } from "react";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { ClientRow } from "@/components/panel/client-row";
import { createClientAction } from "@/lib/panel/client-actions";
import { clientSearchFilter } from "@/lib/phone";
import { SubmitButton } from "@/components/ui/submit-button";
import { ActionToast } from "@/components/panel/action-toast";

const inputClass = "h-12 rounded-xl border border-border bg-background px-4";

const ERRORS: Record<string, string> = {
  name: "Müşterinin adını yazın.",
  phone: "Telefon numarası geçersiz.",
  phone_taken: "Bu telefon numarası başka bir müşteride kayıtlı.",
};

export default async function MusterilerPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ q?: string; error?: string }>;
}) {
  const { tenant } = await params;
  const { q, error } = await searchParams;
  const salon = await getPanelSalon(tenant);
  const supabase = await createClient();
  const query = q?.trim() ?? "";

  let clientsQuery = supabase
    .from("clients")
    .select("id, full_name, phone, note, created_at, visits(status, paid_total, paid_at)")
    .eq("salon_id", salon.id)
    .order("full_name")
    .limit(200);
  if (query) {
    clientsQuery = clientsQuery.or(clientSearchFilter(query));
  }
  const { data: clients } = await clientsQuery;

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <ActionToast savedMessage="Müşteri eklendi" errorMessage={error ? ERRORS[error] : null} />
      </Suspense>

      <form className="flex max-w-xl gap-2" action="/panel/gunluk/musteriler">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <input
            name="q"
            defaultValue={query}
            placeholder="Ad veya telefon"
            className="h-12 w-full rounded-xl border border-border bg-background pl-11 pr-4"
          />
        </div>
        <SubmitButton className="h-12 cursor-pointer rounded-xl border border-border px-5 font-medium">
          Ara
        </SubmitButton>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full min-w-[560px] text-left">
          <thead className="text-xs uppercase tracking-wide text-muted-foreground">
            <tr className="border-b border-border">
              <th className="p-3 font-medium">Müşteri</th>
              <th className="p-3 font-medium">Telefon</th>
              <th className="p-3 text-right font-medium">Ziyaret</th>
              <th className="p-3 text-right font-medium">Toplam harcama</th>
              <th className="p-3 font-medium">Son ziyaret</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {!clients?.length ? (
              <tr>
                <td colSpan={6} className="p-4 text-muted-foreground">
                  {query ? "Eşleşen müşteri yok." : "Henüz müşteri yok."}
                </td>
              </tr>
            ) : null}
            {clients?.map((c) => {
              const paid = c.visits.filter((v) => v.status === "paid");
              const spent = paid.reduce((s, v) => s + Number(v.paid_total ?? 0), 0);
              const last = paid.map((v) => v.paid_at ?? "").sort().at(-1);
              const lastVisitLabel = last ? new Date(last).toLocaleDateString("tr-TR", { timeZone: salon.timezone }) : "—";
              return (
                <ClientRow
                  key={c.id}
                  tenant={tenant}
                  client={{ id: c.id, full_name: c.full_name, phone: c.phone, note: c.note, visitCount: paid.length, spent }}
                  lastVisitLabel={lastVisitLabel}
                />
              );
            })}
          </tbody>
        </table>
      </div>

      <form
        action={createClientAction.bind(null, tenant)}
        className="grid max-w-xl gap-2 rounded-2xl border border-dashed border-border p-4 sm:grid-cols-[1fr_1fr_auto]"
      >
        <input name="full_name" required placeholder="Ad Soyad" className={inputClass} />
        <input name="phone" type="tel" placeholder="Telefon (isteğe bağlı)" className={inputClass} />
        <SubmitButton className="h-12 cursor-pointer rounded-xl bg-primary px-5 font-medium text-primary-foreground">
          Yeni müşteri ekle
        </SubmitButton>
      </form>
    </div>
  );
}
