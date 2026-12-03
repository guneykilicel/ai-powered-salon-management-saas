"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import {
  createAppointment,
  findClientByPhone,
  panelAvailability,
  searchClients,
  type CreateAppointmentInput,
} from "@/lib/panel/appointment-actions";
import type { AvailabilityResult } from "@/lib/booking/availability";
import { formatTrPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/lib/toast";

type Service = { id: string; name: string; duration_min: number };
type Employee = { id: string; full_name: string; color: string };
type FoundClient = { id: string; full_name: string; phone: string | null };

const chip = (active: boolean) =>
  cn(
    "cursor-pointer rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors",
    active ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground",
  );

const CLOSED: Record<string, string> = {
  salon_closed: "Salon bu gün kapalı (Kapalı Günler).",
  day_closed: "Bu gün çalışma saati yok.",
  past: "Geçmiş bir gün seçildi.",
  no_services: "İşlem seçin.",
};

export function AppointmentForm({
  slug,
  services,
  employees,
  initialDay,
  today,
}: {
  slug: string;
  services: Service[];
  employees: Employee[];
  initialDay: string;
  today: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<FoundClient[]>([]);
  const [client, setClient] = useState<FoundClient | null>(null);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [day, setDay] = useState(initialDay);
  const [time, setTime] = useState("");
  const [source, setSource] = useState<CreateAppointmentInput["source"]>("phone");
  const [note, setNote] = useState("");
  const [availability, setAvailability] = useState<AvailabilityResult | null>(null);
  const [isSaving, startSaving] = useTransition();

  // Müşteri arama (yazmayı bırakınca)
  useEffect(() => {
    if (client || query.trim().length < 2) return;
    const t = setTimeout(() => {
      searchClients(slug, query).then(setFound);
    }, 250);
    return () => clearTimeout(t);
  }, [query, client, slug]);

  // Aynı müşteri ikinci kez oluşturulmasın: yazılan telefon zaten kayıtlıysa
  // o müşteri otomatik seçilir.
  useEffect(() => {
    if (client || !newPhone.trim()) return;
    const t = setTimeout(() => {
      findClientByPhone(slug, newPhone).then((found) => {
        if (found) {
          setClient(found);
          setNewName("");
          setNewPhone("");
        }
      });
    }, 500);
    return () => clearTimeout(t);
  }, [newPhone, client, slug]);

  // İşlem/çalışan/gün değişince boş saatleri yeniden hesapla
  useEffect(() => {
    let cancelled = false;
    const run = serviceIds.length
      ? panelAvailability(slug, { day, serviceIds, employeeId })
      : Promise.resolve(null);
    run.then((r) => {
      if (!cancelled) setAvailability(r);
    });
    return () => {
      cancelled = true;
    };
  }, [slug, day, serviceIds, employeeId]);

  const duration = services.filter((s) => serviceIds.includes(s.id)).reduce((s, x) => s + x.duration_min, 0);
  const employeeName = new Map(employees.map((e) => [e.id, e.full_name]));
  const hasClient = Boolean(client) || newName.trim().length > 0;

  function toggleService(id: string) {
    setTime("");
    setServiceIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  function save() {
    startSaving(async () => {
      const result = await createAppointment(slug, {
        client: client ? { id: client.id } : { fullName: newName, phone: newPhone },
        serviceIds,
        employeeId,
        day,
        time,
        source,
        note,
      });
      if (result.ok) {
        toast.success("Randevu oluşturuldu");
        router.push(`/panel/gunluk/randevular?gun=${day}`);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="max-w-3xl space-y-8">
      <section className="space-y-3">
        <h2 className="font-heading text-lg font-medium">1. Müşteri</h2>
        {client ? (
          <div className="flex items-center justify-between rounded-xl border border-primary/40 bg-primary/5 px-4 py-3">
            <span>
              <strong>{client.full_name}</strong>
              {client.phone ? <span className="text-muted-foreground"> · {formatTrPhone(client.phone)}</span> : null}
            </span>
            <button type="button" onClick={() => setClient(null)} className="cursor-pointer text-sm text-muted-foreground underline">
              Değiştir
            </button>
          </div>
        ) : (
          <>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (e.target.value.trim().length < 2) setFound([]);
                }}
                placeholder="Kayıtlı müşteri ara (ad veya telefon)"
                className="h-12 w-full rounded-xl border border-border bg-background pl-11 pr-4"
              />
            </div>
            {found.length ? (
              <div className="flex flex-wrap gap-2">
                {found.map((c) => (
                  <button key={c.id} type="button" onClick={() => setClient(c)} className={chip(false)}>
                    {c.full_name}
                    {c.phone ? ` · ${formatTrPhone(c.phone)}` : ""}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="veya yeni müşteri: Ad Soyad"
                className="h-12 rounded-xl border border-border bg-background px-4"
              />
              <input
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                type="tel"
                autoComplete="off"
                placeholder="Telefon (isteğe bağlı)"
                className="h-12 rounded-xl border border-border bg-background px-4"
              />
            </div>
          </>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-lg font-medium">
          2. İşlemler {duration ? <span className="text-sm font-normal text-muted-foreground">· toplam {duration} dk</span> : null}
        </h2>
        <div className="flex flex-wrap gap-2">
          {services.map((s) => (
            <button key={s.id} type="button" onClick={() => toggleService(s.id)} className={chip(serviceIds.includes(s.id))}>
              {s.name}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-lg font-medium">3. Çalışan</h2>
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
              style={{ borderLeft: `4px solid ${e.color}` }}
            >
              {e.full_name}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-lg font-medium">4. Gün ve saat</h2>
        <input
          type="date"
          value={day}
          min={today}
          onChange={(e) => { setDay(e.target.value); setTime(""); }}
          className="h-12 rounded-xl border border-border bg-background px-4"
        />
        {!serviceIds.length ? (
          <p className="text-sm text-muted-foreground">Boş saatleri görmek için işlem seçin.</p>
        ) : availability?.closedReason ? (
          <p className="text-sm text-muted-foreground">{CLOSED[availability.closedReason] ?? "Bu gün randevu yok."}</p>
        ) : availability && !availability.slots.length ? (
          <p className="text-sm text-muted-foreground">Bu gün boş saat kalmadı.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {availability?.slots.map((s) => (
              <button
                key={s.time}
                type="button"
                onClick={() => setTime(s.time)}
                title={s.employeeIds.map((id) => employeeName.get(id)).join(", ")}
                className={chip(time === s.time)}
              >
                {s.time}
              </button>
            ))}
          </div>
        )}
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Listede olmayan saat:
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="h-10 rounded-lg border border-border bg-background px-3 text-foreground"
          />
        </label>
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-lg font-medium">5. Nereden geldi?</h2>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["phone", "Telefon / WhatsApp"],
              ["walk_in", "Dükkâna geldi"],
              ["other", "Diğer"],
            ] as const
          ).map(([key, label]) => (
            <button key={key} type="button" onClick={() => setSource(key)} className={chip(source === key)}>
              {label}
            </button>
          ))}
        </div>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Not (isteğe bağlı)"
          className="h-12 w-full rounded-xl border border-border bg-background px-4"
        />
      </section>

      {!isSaving && (!hasClient || !serviceIds.length || !time) ? (
        <p className="text-sm text-muted-foreground">
          Eksik: {[!hasClient && "müşteri", !serviceIds.length && "işlem", !time && "saat (boş saat yoksa “Listede olmayan saat” alanına yazın)"].filter(Boolean).join(", ")}.
        </p>
      ) : null}

      <button
        type="button"
        onClick={save}
        disabled={isSaving || !hasClient || !serviceIds.length || !time}
        className="flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary text-lg font-semibold text-primary-foreground disabled:opacity-50"
      >
        {isSaving ? <Spinner className="size-5" /> : null}
        {isSaving ? "Kaydediliyor…" : time ? `Randevuyu kaydet · ${day.split("-").reverse().join(".")} ${time}` : "Randevuyu kaydet"}
      </button>
    </div>
  );
}
