"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAvailability, type AvailabilityResult } from "@/lib/booking/availability";
import { findOrCreateClient } from "@/lib/panel/clients";
import { normalizeTrPhone } from "@/lib/phone";

// Girişsiz online randevu. Tablolar anon'a kapalı (RLS) olduğu için burada
// service-role client kullanılıyor — bu yüzden her girdi sunucuda yeniden
// doğrulanıyor: salon aktif ve online açık mı, seçilen saat gerçekten boş
// mu, işlemler/çalışan online'a açık mı, telefon geçerli mi.

const MAX_FUTURE_PER_PHONE = 3;

async function getOnlineSalon(slug: string) {
  const supabase = createAdminClient();
  const { data: salon } = await supabase
    .from("salons")
    .select("id, timezone, status, booking_settings(online_enabled)")
    .eq("slug", slug)
    .maybeSingle();
  if (!salon || salon.status !== "active" || !salon.booking_settings?.online_enabled) return null;
  return { supabase, salon };
}

export async function publicAvailability(
  slug: string,
  input: { day: string; serviceIds: string[]; employeeId: string | null },
): Promise<AvailabilityResult> {
  const ctx = await getOnlineSalon(slug);
  if (!ctx || !/^\d{4}-\d{2}-\d{2}$/.test(input.day)) {
    return { slots: [], durationMin: 0, closedReason: "salon_closed" };
  }
  return getAvailability(ctx.supabase, {
    salonId: ctx.salon.id,
    timeZone: ctx.salon.timezone,
    day: input.day,
    serviceIds: input.serviceIds.slice(0, 10),
    employeeId: input.employeeId,
    online: true,
  });
}

export type OnlineBookingResult =
  | { ok: true; start: string; employeeName: string | null }
  | { ok: false; error: string };

export async function createOnlineAppointment(
  slug: string,
  input: {
    serviceIds: string[];
    employeeId: string | null;
    day: string;
    time: string;
    fullName: string;
    phone: string;
    website?: string; // bot tuzağı: gerçek kullanıcı bu alanı görmez
  },
): Promise<OnlineBookingResult> {
  if (input.website) return { ok: false, error: "İstek reddedildi." };

  const ctx = await getOnlineSalon(slug);
  if (!ctx) return { ok: false, error: "Bu salon şu an online randevu almıyor." };
  const { supabase, salon } = ctx;

  const fullName = input.fullName.trim();
  if (fullName.length < 2 || fullName.length > 100) return { ok: false, error: "Adınızı ve soyadınızı yazın." };
  const phone = normalizeTrPhone(input.phone);
  if (!phone) return { ok: false, error: "Geçerli bir telefon numarası yazın (ör. 0532 123 45 67)." };

  // Seçilen saat hâlâ boş mu? (Sayfa açıkken başkası almış olabilir.)
  const availability = await getAvailability(supabase, {
    salonId: salon.id,
    timeZone: salon.timezone,
    day: input.day,
    serviceIds: input.serviceIds.slice(0, 10),
    employeeId: input.employeeId,
    online: true,
  });
  const slot = availability.slots.find((s) => s.time === input.time);
  if (!slot) return { ok: false, error: "Seçtiğiniz saat artık dolu. Lütfen başka bir saat seçin." };
  const employeeId = input.employeeId ?? slot.employeeIds[0];
  if (!slot.employeeIds.includes(employeeId)) {
    return { ok: false, error: "Seçtiğiniz saat artık dolu. Lütfen başka bir saat seçin." };
  }

  const clientId = await findOrCreateClient(supabase, salon.id, fullName, phone);

  const { count } = await supabase
    .from("appointments")
    .select("id", { count: "exact", head: true })
    .eq("client_id", clientId)
    .eq("status", "scheduled")
    .gte("starts_at", new Date().toISOString());
  if ((count ?? 0) >= MAX_FUTURE_PER_PHONE) {
    return { ok: false, error: "Bu telefonla zaten birden fazla bekleyen randevunuz var. Değişiklik için salonu arayın." };
  }

  const start = new Date(slot.start);
  const end = new Date(start.getTime() + availability.durationMin * 60000);
  const { data: appt, error } = await supabase
    .from("appointments")
    .insert({
      salon_id: salon.id,
      client_id: clientId,
      employee_id: employeeId,
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      source: "online",
    })
    .select("id, employees(full_name)")
    .single();

  if (error) {
    if (error.code === "23P01") return { ok: false, error: "Seçtiğiniz saat az önce doldu. Lütfen başka bir saat seçin." };
    return { ok: false, error: "Randevu kaydedilemedi, lütfen tekrar deneyin." };
  }

  await supabase
    .from("appointment_services")
    .insert(input.serviceIds.slice(0, 10).map((id) => ({ appointment_id: appt.id, service_id: id, salon_id: salon.id })));

  revalidatePath(`/${slug}/panel/gunluk`, "layout");
  return { ok: true, start: start.toISOString(), employeeName: appt.employees?.full_name ?? null };
}
