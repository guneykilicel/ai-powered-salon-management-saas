import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { parseWorkingHours } from "@/lib/booking/working-hours";
import { computeSlots, isoWeekday, type Slot } from "@/lib/booking/slots";
import { addDays, localDay, zonedDayRange } from "@/lib/time";

type Client = SupabaseClient<Database>;

export type AvailabilityResult = {
  slots: { time: string; start: string; employeeIds: string[] }[];
  durationMin: number;
  closedReason?: "salon_closed" | "day_closed" | "too_far" | "past" | "no_services";
};

// Panel (manuel) ve online randevu ortak boş saat hesabı. `online` true ise
// yalnızca online'a açık işlemler/çalışanlar ve salonun bildirim/ileri tarih
// kuralları uygulanır; panelde personel istediği güne randevu yazabilir
// (sadece geçmiş saatler hariç).
export async function getAvailability(
  supabase: Client,
  opts: {
    salonId: string;
    timeZone: string;
    day: string;
    serviceIds: string[];
    employeeId: string | null;
    online: boolean;
  },
): Promise<AvailabilityResult> {
  const { salonId, timeZone, day, serviceIds, employeeId, online } = opts;
  const today = localDay(new Date(), timeZone);
  if (day < today) return { slots: [], durationMin: 0, closedReason: "past" };

  const [dayStart, dayEnd] = zonedDayRange(day, timeZone);

  let servicesQuery = supabase
    .from("service_catalog")
    .select("id, duration_min")
    .eq("salon_id", salonId)
    .eq("is_active", true)
    .in("id", serviceIds.length ? serviceIds : ["00000000-0000-0000-0000-000000000000"]);
  if (online) servicesQuery = servicesQuery.eq("show_online", true);

  let employeesQuery = supabase
    .from("employees")
    .select("id")
    .eq("salon_id", salonId)
    .eq("is_active", true)
    .order("sort_order");
  if (online) employeesQuery = employeesQuery.eq("accepts_online", true);
  if (employeeId) employeesQuery = employeesQuery.eq("id", employeeId);

  const [{ data: settings }, { data: services }, { data: employees }, { data: closed }, { data: appts }] =
    await Promise.all([
      supabase.from("booking_settings").select("*").eq("salon_id", salonId).maybeSingle(),
      servicesQuery,
      employeesQuery,
      supabase.from("closed_dates").select("employee_id").eq("salon_id", salonId).eq("date", day),
      supabase
        .from("appointments")
        .select("employee_id, starts_at, ends_at")
        .eq("salon_id", salonId)
        .not("status", "in", "(cancelled,no_show)")
        .not("employee_id", "is", null)
        .lt("starts_at", dayEnd)
        .gt("ends_at", dayStart),
    ]);

  const durationMin = (services ?? []).reduce((s, x) => s + x.duration_min, 0);
  if (!services?.length || services.length !== serviceIds.length) {
    return { slots: [], durationMin, closedReason: "no_services" };
  }

  if (online && settings && day > addDays(today, settings.max_days_ahead)) {
    return { slots: [], durationMin, closedReason: "too_far" };
  }
  if (closed?.some((c) => c.employee_id === null)) {
    return { slots: [], durationMin, closedReason: "salon_closed" };
  }

  const hours = parseWorkingHours(settings?.working_hours)[isoWeekday(day)];
  if (!hours) return { slots: [], durationMin, closedReason: "day_closed" };

  const onLeave = new Set((closed ?? []).map((c) => c.employee_id));
  const employeeIds = (employees ?? []).map((e) => e.id).filter((id) => !onLeave.has(id));
  const noticeMin = online ? (settings?.min_notice_minutes ?? 0) : 0;

  const slots: Slot[] = computeSlots({
    day,
    timeZone,
    hours,
    slotMinutes: settings?.slot_minutes ?? 30,
    durationMin,
    employeeIds,
    busy: (appts ?? []).map((a) => ({
      employeeId: a.employee_id as string,
      start: new Date(a.starts_at),
      end: new Date(a.ends_at),
    })),
    notBefore: new Date(Date.now() + noticeMin * 60000),
  });

  return {
    slots: slots.map((s) => ({ time: s.time, start: s.start.toISOString(), employeeIds: s.employeeIds })),
    durationMin,
  };
}

// Belirli bir başlangıç anı için toplam süreyi hesaplar ve bitişi döner.
export async function serviceDuration(supabase: Client, salonId: string, serviceIds: string[]) {
  const { data } = await supabase
    .from("service_catalog")
    .select("id, duration_min")
    .eq("salon_id", salonId)
    .in("id", serviceIds);
  return (data ?? []).reduce((s, x) => s + x.duration_min, 0);
}
