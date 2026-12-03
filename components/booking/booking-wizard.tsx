"use client";

import { useEffect, useState, useTransition } from "react";
import { CalendarCheck, Check } from "lucide-react";
import { createOnlineAppointment, publicAvailability } from "@/lib/booking/public-actions";
import type { AvailabilityResult } from "@/lib/booking/availability";
import { formatTL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/lib/toast";

type Service = { id: string; name: string; duration_min: number; default_price: number | null };
type Employee = { id: string; full_name: string };

const CLOSED: Record<string, string> = {
  salon_closed: "Salon bu gün kapalı.",
  day_closed: "Bu gün çalışmıyoruz.",
  too_far: "Bu tarih için henüz randevu açılmadı.",
  past: "Geçmiş bir gün seçildi.",
  no_services: "İşlem seçin.",
};

function dayChipLabel(day: string) {
  const d = new Date(`${day}T12:00:00Z`);
  return {
    weekday: d.toLocaleDateString("tr-TR", { weekday: "short", timeZone: "UTC" }),
    date: d.toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" }),
  };
}

export function BookingWizard({
  slug,
  salonName,
  services,
  employees,
  days,
  accent,
}: {
  slug: string;
  salonName: string;
  services: Service[];
  employees: Employee[];
  days: string[];
  accent: string;
}) {
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [day, setDay] = useState(days[0]);
  const [time, setTime] = useState("");
  const [availability, setAvailability] = useState<AvailabilityResult | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [done, setDone] = useState<{ start: string; employeeName: string | null } | null>(null);
  const [isSaving, startSaving] = useTransition();

  useEffect(() => {
    if (!serviceIds.length) return;
    let cancelled = false;
    // Boş saatler sunucudan gelene kadar "yükleniyor" göstergesi.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoadingSlots(true);
    publicAvailability(slug, { day, serviceIds, employeeId }).then((r) => {
      if (cancelled) return;
      setAvailability(r);
      setLoadingSlots(false);
    });
    return () => {
      cancelled = true;
    };
  }, [slug, day, serviceIds, employeeId]);

  const chosen = services.filter((s) => serviceIds.includes(s.id));
  const duration = chosen.reduce((s, x) => s + x.duration_min, 0);
  const style = { "--accent": accent } as React.CSSProperties;

  const chip = (active: boolean) =>
    cn(
      "cursor-pointer rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors",
      active
        ? "border-[var(--accent)] bg-[color-mix(in_oklch,var(--accent)_12%,transparent)] text-foreground"
        : "border-border bg-card text-muted-foreground hover:text-foreground",
    );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startSaving(async () => {
      const result = await createOnlineAppointment(slug, {
        serviceIds,
        employeeId,
        day,
        time,
        fullName,
        phone,
        website,
      });
      if (result.ok) {
        setDone({ start: result.start, employeeName: result.employeeName });
      } else {
        toast.error(result.error);
        // Saat dolduysa listeyi tazele
        setTime("");
        setAvailability(await publicAvailability(slug, { day, serviceIds, employeeId }));
      }
    });
  }

  if (done) {
    const when = new Date(done.start).toLocaleString("tr-TR", {
      timeZone: "Europe/Istanbul",
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "2-digit",
      minute: "2-digit",
    });
    return (
      <div style={style} className="space-y-4 rounded-2xl border border-border bg-card p-8 text-center">
        <CalendarCheck className="mx-auto size-12 text-[var(--accent)]" />
        <h2 className="font-heading text-2xl font-semibold">Randevunuz alındı</h2>
        <p className="text-muted-foreground">
          <strong className="text-foreground">{when}</strong>
          <br />
          {chosen.map((s) => s.name).join(", ")}
          {done.employeeName ? ` · ${done.employeeName}` : ""}
        </p>
        <p className="text-sm text-muted-foreground">
          {salonName} sizi bekliyor. Değişiklik için lütfen salonu arayın.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} style={style} className="space-y-8">
      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold">1. Hangi işlem?</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {services.map((s) => {
            const active = serviceIds.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setTime("");
                  setServiceIds((ids) => (active ? ids.filter((x) => x !== s.id) : [...ids, s.id]));
                }}
                className={chip(active)}
              >
                <span className="flex items-center justify-between gap-2">
                  {s.name}
                  {active ? <Check className="size-4 text-[var(--accent)]" /> : null}
                </span>
                <span className="block text-xs font-normal text-muted-foreground">
                  {s.duration_min} dk{s.default_price !== null ? ` · ${formatTL(s.default_price)}` : ""}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {serviceIds.length ? (
        <>
          {employees.length > 1 ? (
            <section className="space-y-3">
              <h2 className="font-heading text-lg font-semibold">2. Kimden?</h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => { setEmployeeId(null); setTime(""); }} className={chip(employeeId === null)}>
                  Fark etmez
                </button>
                {employees.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => { setEmployeeId(e.id); setTime(""); }}
                    className={chip(employeeId === e.id)}
                  >
                    {e.full_name}
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <section className="space-y-3">
            <h2 className="font-heading text-lg font-semibold">
              {employees.length > 1 ? "3." : "2."} Ne zaman?{" "}
              <span className="text-sm font-normal text-muted-foreground">({duration} dk)</span>
            </h2>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {days.map((d) => {
                const l = dayChipLabel(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => { setDay(d); setTime(""); }}
                    className={cn(chip(day === d), "flex min-w-16 shrink-0 flex-col items-center px-3 py-2 text-center")}
                  >
                    <span className="text-xs uppercase">{l.weekday}</span>
                    <span>{l.date}</span>
                  </button>
                );
              })}
            </div>
            {loadingSlots && !availability ? (
              <p className="text-sm text-muted-foreground">Boş saatler yükleniyor…</p>
            ) : availability?.closedReason ? (
              <p className="text-sm text-muted-foreground">{CLOSED[availability.closedReason]}</p>
            ) : availability && !availability.slots.length ? (
              <p className="text-sm text-muted-foreground">Bu gün için boş saat kalmadı, başka bir gün seçin.</p>
            ) : (
              <div className={cn("grid grid-cols-4 gap-2 sm:grid-cols-6", loadingSlots && "opacity-50")}>
                {availability?.slots.map((s) => (
                  <button key={s.time} type="button" onClick={() => setTime(s.time)} className={cn(chip(time === s.time), "text-center")}>
                    {s.time}
                  </button>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}

      {time ? (
        <section className="space-y-3">
          <h2 className="font-heading text-lg font-semibold">Bilgileriniz</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              autoComplete="name"
              placeholder="Ad Soyad"
              className="h-12 rounded-xl border border-border bg-background px-4"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              type="tel"
              autoComplete="tel"
              placeholder="Telefon (05xx xxx xx xx)"
              className="h-12 rounded-xl border border-border bg-background px-4"
            />
          </div>
          <input
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            name="website"
            className="hidden"
          />
          <button
            type="submit"
            disabled={isSaving}
            className="flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--accent)] text-lg font-semibold text-white disabled:opacity-60"
          >
            {isSaving ? <Spinner className="size-5" /> : null}
            {isSaving
              ? "Gönderiliyor…"
              : `Randevu al · ${dayChipLabel(day).date} ${time}`}
          </button>
        </section>
      ) : null}
    </form>
  );
}
