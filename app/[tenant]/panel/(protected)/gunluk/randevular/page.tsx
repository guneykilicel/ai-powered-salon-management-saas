import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { setAppointmentStatus } from "@/lib/panel/appointment-actions";
import { openVisitFromAppointment } from "@/lib/panel/pos-actions";
import { formatTrPhone } from "@/lib/phone";
import { addDays, formatTime, localDay, zonedDayRange } from "@/lib/time";
import { cn } from "@/lib/utils";
import { SubmitButton } from "@/components/ui/submit-button";

const STATUS: Record<string, { label: string; className: string }> = {
  scheduled: { label: "Bekliyor", className: "bg-secondary text-foreground" },
  arrived: { label: "Geldi", className: "bg-primary/15 text-primary" },
  completed: { label: "Tamamlandı", className: "bg-primary text-primary-foreground" },
  cancelled: { label: "İptal", className: "bg-muted text-muted-foreground line-through" },
  no_show: { label: "Gelmedi", className: "bg-destructive/10 text-destructive" },
};

const SOURCE: Record<string, string> = { online: "Online", phone: "Telefon", walk_in: "Dükkân", other: "Diğer" };

function dayLabel(day: string, opts: Intl.DateTimeFormatOptions) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("tr-TR", { timeZone: "UTC", ...opts });
}

export default async function RandevularPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ gun?: string; gorunum?: string }>;
}) {
  const { tenant } = await params;
  const sp = await searchParams;
  const salon = await getPanelSalon(tenant);
  const supabase = await createClient();
  const today = localDay(new Date(), salon.timezone);
  const day = sp.gun && /^\d{4}-\d{2}-\d{2}$/.test(sp.gun) ? sp.gun : today;
  const week = sp.gorunum === "hafta";
  const span = week ? 7 : 1;
  const [rangeStart] = zonedDayRange(day, salon.timezone);
  const [rangeEnd] = zonedDayRange(addDays(day, span), salon.timezone);

  const [{ data: appts }, { data: employees }] = await Promise.all([
    supabase
      .from("appointments")
      .select(
        "id, starts_at, ends_at, status, source, note, employee_id, clients(full_name, phone), appointment_services(service_catalog(name))",
      )
      .eq("salon_id", salon.id)
      .gte("starts_at", rangeStart)
      .lt("starts_at", rangeEnd)
      .order("starts_at"),
    supabase
      .from("employees")
      .select("id, full_name, color")
      .eq("salon_id", salon.id)
      .eq("is_active", true)
      .order("sort_order"),
  ]);

  const nav = (d: string) => `/panel/gunluk/randevular?gun=${d}${week ? "&gorunum=hafta" : ""}`;
  const employeeById = new Map((employees ?? []).map((e) => [e.id, e]));

  type Appt = NonNullable<typeof appts>[number];
  const card = (a: Appt, showEmployee: boolean) => {
    const status = STATUS[a.status];
    const emp = a.employee_id ? employeeById.get(a.employee_id) : undefined;
    const services = a.appointment_services.map((s) => s.service_catalog?.name).filter(Boolean).join(", ");
    const active = a.status === "scheduled";
    return (
      <div
        key={a.id}
        className={cn("space-y-2 rounded-xl border border-border bg-card p-3", !active && a.status !== "arrived" && "opacity-70")}
        style={emp ? { borderLeft: `4px solid ${emp.color}` } : undefined}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-primary">
            {formatTime(a.starts_at, salon.timezone)}–{formatTime(a.ends_at, salon.timezone)}
          </span>
          <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", status?.className)}>{status?.label}</span>
        </div>
        <div>
          <p className="font-semibold">{a.clients?.full_name}</p>
          <p className="text-xs text-muted-foreground">
            {[a.clients?.phone ? formatTrPhone(a.clients.phone) : null, SOURCE[a.source], showEmployee ? emp?.full_name : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {services ? <p className="text-sm">{services}</p> : null}
          {a.note ? <p className="text-xs italic text-muted-foreground">{a.note}</p> : null}
        </div>
        {active ? (
          <div className="flex flex-wrap gap-1.5">
            <form action={openVisitFromAppointment.bind(null, tenant, a.id)}>
              <SubmitButton className="cursor-pointer rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground">
                Geldi
              </SubmitButton>
            </form>
            <form action={setAppointmentStatus.bind(null, tenant, a.id, "no_show")}>
              <SubmitButton className="cursor-pointer rounded-lg border border-border px-3 py-1.5 text-xs font-medium">
                Gelmedi
              </SubmitButton>
            </form>
            <form action={setAppointmentStatus.bind(null, tenant, a.id, "cancelled")}>
              <SubmitButton className="cursor-pointer rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-destructive">
                İptal
              </SubmitButton>
            </form>
          </div>
        ) : a.status === "cancelled" || a.status === "no_show" ? (
          <form action={setAppointmentStatus.bind(null, tenant, a.id, "scheduled")}>
            <SubmitButton className="cursor-pointer text-xs text-muted-foreground underline">
              Geri al
            </SubmitButton>
          </form>
        ) : null}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <Link href={nav(addDays(day, -span))} aria-label="Önceki" className="flex size-10 items-center justify-center rounded-lg border border-border">
            <ChevronLeft className="size-5" />
          </Link>
          <Link href={nav(today)} className="flex h-10 items-center rounded-lg border border-border px-3 text-sm font-medium">
            Bugün
          </Link>
          <Link href={nav(addDays(day, span))} aria-label="Sonraki" className="flex size-10 items-center justify-center rounded-lg border border-border">
            <ChevronRight className="size-5" />
          </Link>
        </div>
        <h1 className="font-heading text-xl font-semibold">
          {week
            ? `${dayLabel(day, { day: "numeric", month: "long" })} – ${dayLabel(addDays(day, 6), { day: "numeric", month: "long" })}`
            : dayLabel(day, { weekday: "long", day: "numeric", month: "long" })}
        </h1>
        <div className="ml-auto flex items-center gap-2">
          <div className="flex rounded-lg border border-border p-0.5 text-sm">
            <Link href={`/panel/gunluk/randevular?gun=${day}`} className={cn("rounded-md px-3 py-1.5", !week && "bg-secondary font-medium")}>
              Gün
            </Link>
            <Link href={`/panel/gunluk/randevular?gun=${day}&gorunum=hafta`} className={cn("rounded-md px-3 py-1.5", week && "bg-secondary font-medium")}>
              Hafta
            </Link>
          </div>
          <Link
            href={`/panel/gunluk/randevular/yeni?gun=${day}`}
            className="flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            <Plus className="size-4" /> Yeni randevu
          </Link>
        </div>
      </div>

      {week ? (
        <div className="space-y-5">
          {Array.from({ length: 7 }, (_, i) => addDays(day, i)).map((d) => {
            const list = (appts ?? []).filter((a) => localDay(new Date(a.starts_at), salon.timezone) === d);
            return (
              <section key={d} className="space-y-2">
                <Link href={`/panel/gunluk/randevular?gun=${d}`} className={cn("text-sm font-semibold hover:underline", d === today && "text-primary")}>
                  {dayLabel(d, { weekday: "long", day: "numeric", month: "long" })} · {list.length} randevu
                </Link>
                {list.length ? (
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{list.map((a) => card(a, true))}</div>
                ) : null}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto pb-2">
          <div
            className="grid gap-3"
            style={{ gridTemplateColumns: `repeat(${Math.max(1, employees?.length ?? 0)}, minmax(220px, 1fr))` }}
          >
            {(employees ?? []).map((e) => {
              const list = (appts ?? []).filter((a) => a.employee_id === e.id);
              return (
                <div key={e.id} data-employee={e.full_name} className="space-y-2">
                  <p className="flex items-center gap-2 border-b border-border pb-2 font-medium">
                    <span className="size-3 rounded-full" style={{ background: e.color }} />
                    {e.full_name}
                    <span className="text-sm font-normal text-muted-foreground">({list.filter((a) => a.status === "scheduled").length})</span>
                  </p>
                  {list.length ? list.map((a) => card(a, false)) : <p className="text-sm text-muted-foreground">Randevu yok</p>}
                </div>
              );
            })}
          </div>
          {!employees?.length ? (
            <p className="text-muted-foreground">Önce Yönetim → Çalışanlar&apos;dan çalışan ekleyin.</p>
          ) : null}
        </div>
      )}
    </div>
  );
}
