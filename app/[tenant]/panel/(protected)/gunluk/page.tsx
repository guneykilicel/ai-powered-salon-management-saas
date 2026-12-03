import { Suspense } from "react";
import Link from "next/link";
import { Search, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { openVisitForClient, openVisitFromAppointment, openVisitNewClient } from "@/lib/panel/pos-actions";
import { clientSearchFilter, formatTrPhone } from "@/lib/phone";
import { formatTime, localDay, zonedDayRange } from "@/lib/time";
import { SubmitButton } from "@/components/ui/submit-button";
import { ActionToast } from "@/components/panel/action-toast";

const ERRORS: Record<string, string> = {
  name: "Müşterinin adını yazın.",
  phone: "Telefon numarası geçersiz (ör. 0532 123 45 67).",
};

const bigButton =
  "flex min-h-24 w-full cursor-pointer flex-col justify-center rounded-2xl border border-border bg-card px-5 py-4 text-left transition-colors hover:border-primary/50 active:scale-[0.99]";

export default async function BugunPage({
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
  const today = localDay(new Date(), salon.timezone);
  const [dayStart, dayEnd] = zonedDayRange(today, salon.timezone);
  const query = q?.trim() ?? "";

  const [{ data: openVisits }, { data: appointments }, { data: paidToday }, { data: found }] =
    await Promise.all([
      supabase
        .from("visits")
        .select("id, opened_at, clients(full_name), visit_items(id)")
        .eq("salon_id", salon.id)
        .eq("status", "open")
        .order("opened_at"),
      supabase
        .from("appointments")
        .select("id, starts_at, status, clients(full_name), employees(full_name, color), appointment_services(service_catalog(name))")
        .eq("salon_id", salon.id)
        .eq("status", "scheduled")
        .gte("starts_at", dayStart)
        .lt("starts_at", dayEnd)
        .order("starts_at"),
      supabase
        .from("visits")
        .select("id, clients(full_name)")
        .eq("salon_id", salon.id)
        .eq("status", "paid")
        .gte("paid_at", dayStart)
        .lt("paid_at", dayEnd)
        .order("paid_at", { ascending: false }),
      query.length >= 2
        ? supabase
            .from("clients")
            .select("id, full_name, phone")
            .eq("salon_id", salon.id)
            .or(clientSearchFilter(query))
            .order("full_name")
            .limit(12)
        : Promise.resolve({ data: null }),
    ]);

  return (
    <div className="space-y-10">
      <Suspense fallback={null}>
        <ActionToast errorMessage={error ? ERRORS[error] : null} />
      </Suspense>

      <section className="space-y-3">
        <h2 className="font-heading text-xl font-semibold">Dükkândakiler</h2>
        {!openVisits?.length ? (
          <p className="rounded-2xl border border-dashed border-border px-5 py-6 text-sm text-muted-foreground">
            Şu an açık adisyon yok. Randevusu olan müşteriye ya da aşağıdan yeni gelen müşteriye dokunun.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {openVisits.map((v) => (
              <Link key={v.id} href={`/panel/gunluk/adisyon/${v.id}`} className={bigButton}>
                <span className="text-xl font-semibold">{v.clients?.full_name}</span>
                <span className="mt-1 text-sm text-muted-foreground">
                  {formatTime(v.opened_at, salon.timezone)} · {v.visit_items.length} işlem
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-xl font-semibold">Bugünkü Randevular</h2>
        {!appointments?.length ? (
          <p className="rounded-2xl border border-dashed border-border px-5 py-6 text-sm text-muted-foreground">
            Bugün bekleyen randevu yok.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {appointments.map((a) => (
              <form key={a.id} action={openVisitFromAppointment.bind(null, tenant, a.id)}>
                <SubmitButton
                  className={bigButton}
                  style={a.employees ? { borderLeft: `5px solid ${a.employees.color}` } : undefined}
                >
                  <span className="text-sm font-medium text-primary">{formatTime(a.starts_at, salon.timezone)}</span>
                  <span className="text-xl font-semibold">{a.clients?.full_name}</span>
                  <span className="mt-1 text-sm text-muted-foreground">
                    {a.appointment_services.map((s) => s.service_catalog?.name).filter(Boolean).join(", ") || "İşlem seçilmemiş"}
                    {a.employees ? ` · ${a.employees.full_name}` : ""}
                  </span>
                </SubmitButton>
              </form>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <h2 className="font-heading text-xl font-semibold">Randevusuz Gelen Müşteri</h2>

        <form className="flex gap-2" action="/panel/gunluk">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
            <input
              name="q"
              defaultValue={query}
              placeholder="Kayıtlı müşteri ara (ad veya telefon)"
              className="h-12 w-full rounded-xl border border-border bg-background pl-11 pr-4 text-base"
            />
          </div>
          <SubmitButton className="h-12 cursor-pointer rounded-xl border border-border px-5 font-medium">
            Ara
          </SubmitButton>
        </form>

        {found ? (
          found.length ? (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {found.map((c) => (
                <form key={c.id} action={openVisitForClient.bind(null, tenant, c.id)}>
                  <SubmitButton className={`${bigButton} min-h-16`}>
                    <span className="text-lg font-semibold">{c.full_name}</span>
                    {c.phone ? <span className="text-sm text-muted-foreground">{formatTrPhone(c.phone)}</span> : null}
                  </SubmitButton>
                </form>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">&quot;{query}&quot; ile eşleşen müşteri yok — aşağıdan yeni ekleyin.</p>
          )
        ) : null}

        <form action={openVisitNewClient.bind(null, tenant)} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input
            name="full_name"
            required
            defaultValue={found && !found.length && !/\d/.test(query) ? query : ""}
            placeholder="Ad Soyad"
            className="h-12 rounded-xl border border-border bg-background px-4 text-base"
          />
          <input
            name="phone"
            type="tel"
            placeholder="Telefon (isteğe bağlı)"
            className="h-12 rounded-xl border border-border bg-background px-4 text-base"
          />
          <SubmitButton className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-5 font-medium text-primary-foreground">
            <UserPlus className="size-5" /> Yeni müşteri
          </SubmitButton>
        </form>
      </section>

      {paidToday?.length ? (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Bugün tamamlanan ({paidToday.length})
          </h2>
          <p className="text-sm text-muted-foreground">
            {paidToday.map((v) => v.clients?.full_name).join(" · ")}
          </p>
        </section>
      ) : null}
    </div>
  );
}
