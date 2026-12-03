"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { findOrCreateClient } from "@/lib/panel/clients";
import { getAvailability, serviceDuration, type AvailabilityResult } from "@/lib/booking/availability";
import { clientSearchFilter, normalizeTrPhone } from "@/lib/phone";
import { localDay, zonedDateTime } from "@/lib/time";

export async function panelAvailability(
  slug: string,
  input: { day: string; serviceIds: string[]; employeeId: string | null },
): Promise<AvailabilityResult> {
  const salon = await getPanelSalon(slug);
  const supabase = await createClient();
  return getAvailability(supabase, {
    salonId: salon.id,
    timeZone: salon.timezone,
    day: input.day,
    serviceIds: input.serviceIds,
    employeeId: input.employeeId,
    online: false,
  });
}

export async function searchClients(slug: string, query: string) {
  const q = query.trim();
  if (q.length < 2) return [];
  const salon = await getPanelSalon(slug);
  const supabase = await createClient();
  const { data } = await supabase
    .from("clients")
    .select("id, full_name, phone")
    .eq("salon_id", salon.id)
    .or(clientSearchFilter(q))
    .order("full_name")
    .limit(8);
  return data ?? [];
}

// Aynı müşterinin yanlışlıkla ikinci kayıt olarak oluşturulmasını önlemek
// için: yeni müşteri telefonu, zaten kayıtlı birine ait mi diye kontrol eder.
export async function findClientByPhone(slug: string, phone: string) {
  const normalized = normalizeTrPhone(phone);
  if (!normalized) return null;
  const salon = await getPanelSalon(slug);
  const supabase = await createClient();
  const { data } = await supabase
    .from("clients")
    .select("id, full_name, phone")
    .eq("salon_id", salon.id)
    .eq("phone", normalized)
    .maybeSingle();
  return data ?? null;
}

export type CreateAppointmentInput = {
  client: { id: string } | { fullName: string; phone: string };
  serviceIds: string[];
  employeeId: string | null; // null = uygun olan herhangi bir çalışan
  day: string;
  time: string;
  source: "phone" | "walk_in" | "other";
  note: string;
};

export type CreateAppointmentResult = { ok: true } | { ok: false; error: string };

export async function createAppointment(
  slug: string,
  input: CreateAppointmentInput,
): Promise<CreateAppointmentResult> {
  const salon = await getPanelSalon(slug);
  const supabase = await createClient();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.day) || !/^\d{2}:\d{2}$/.test(input.time)) {
    return { ok: false, error: "Tarih ve saat seçin." };
  }
  if (!input.serviceIds.length) return { ok: false, error: "En az bir işlem seçin." };

  const duration = await serviceDuration(supabase, salon.id, input.serviceIds);
  if (!duration) return { ok: false, error: "İşlem bulunamadı." };
  const start = zonedDateTime(input.day, input.time, salon.timezone);
  const end = new Date(start.getTime() + duration * 60000);

  let clientId: string;
  if ("id" in input.client) {
    clientId = input.client.id;
  } else {
    const name = input.client.fullName.trim();
    if (!name) return { ok: false, error: "Müşterinin adını yazın." };
    const phone = input.client.phone.trim() ? normalizeTrPhone(input.client.phone) : null;
    if (input.client.phone.trim() && !phone) {
      return { ok: false, error: `Telefon numarası geçersiz: "${input.client.phone.trim()}"` };
    }
    clientId = await findOrCreateClient(supabase, salon.id, name, phone);
  }

  // "Fark etmez": o aralıkta randevusu olmayan ilk aktif çalışan.
  let employeeId = input.employeeId;
  if (!employeeId) {
    const [{ data: employees }, { data: busy }, { data: leave }] = await Promise.all([
      supabase.from("employees").select("id").eq("salon_id", salon.id).eq("is_active", true).order("sort_order"),
      supabase
        .from("appointments")
        .select("employee_id")
        .eq("salon_id", salon.id)
        .not("status", "in", "(cancelled,no_show)")
        .lt("starts_at", end.toISOString())
        .gt("ends_at", start.toISOString()),
      supabase
        .from("closed_dates")
        .select("employee_id")
        .eq("salon_id", salon.id)
        .eq("date", localDay(start, salon.timezone))
        .not("employee_id", "is", null),
    ]);
    const busyIds = new Set([...(busy ?? []), ...(leave ?? [])].map((b) => b.employee_id));
    employeeId = employees?.find((e) => !busyIds.has(e.id))?.id ?? null;
    if (!employeeId) return { ok: false, error: "Bu saatte boş çalışan yok." };
  }

  const { data: appt, error } = await supabase
    .from("appointments")
    .insert({
      salon_id: salon.id,
      client_id: clientId,
      employee_id: employeeId,
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      source: input.source,
      note: input.note.trim() || null,
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23P01") return { ok: false, error: "Çalışanın bu saatte başka randevusu var." };
    return { ok: false, error: error.message };
  }

  const { error: svcError } = await supabase
    .from("appointment_services")
    .insert(input.serviceIds.map((id) => ({ appointment_id: appt.id, service_id: id, salon_id: salon.id })));
  if (svcError) return { ok: false, error: svcError.message };

  revalidatePath(`/${slug}/panel/gunluk`, "layout");
  return { ok: true };
}

export async function setAppointmentStatus(
  slug: string,
  appointmentId: string,
  status: "scheduled" | "cancelled" | "no_show",
) {
  const salon = await getPanelSalon(slug);
  const supabase = await createClient();
  const { error } = await supabase
    .from("appointments")
    .update({ status })
    .eq("id", appointmentId)
    .eq("salon_id", salon.id)
    .in("status", ["scheduled", "cancelled", "no_show"]);
  // İptal edilmiş saate bu arada başka randevu yazıldıysa geri alınamaz.
  if (error?.code === "23P01") throw new Error("Bu saate başka randevu yazılmış, geri alınamaz.");
  if (error) throw new Error(error.message);
  revalidatePath(`/${slug}/panel/gunluk`, "layout");
}
