"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { verifyPin } from "@/lib/panel/pin";
import { findOrCreateClient } from "@/lib/panel/clients";
import { normalizeTrPhone } from "@/lib/phone";
import { parseMoney } from "@/lib/money";
import { validatePayments, type PaymentInput } from "@/lib/pos/totals";

// Günlük ekran (tablet) action'ları — tablet modunda da çalışır; erişimi
// salon admin oturumu + RLS sınırlıyor. redirect() hedefleri tarayıcının
// gördüğü yol (/panel/...), revalidatePath ise rewrite edilmiş gerçek yol.

async function ctx(slug: string) {
  return { salon: await getPanelSalon(slug), supabase: await createClient() };
}

function refresh(slug: string) {
  revalidatePath(`/${slug}/panel/gunluk`, "layout");
}

const adisyonUrl = (visitId: string) => `/panel/gunluk/adisyon/${visitId}`;

// Müşterinin açık adisyonu varsa onu, yoksa yenisini döner.
async function openVisit(
  supabase: Awaited<ReturnType<typeof createClient>>,
  salonId: string,
  clientId: string,
  appointmentId: string | null,
): Promise<string> {
  const { data: existing } = await supabase
    .from("visits")
    .select("id")
    .eq("client_id", clientId)
    .eq("status", "open")
    .maybeSingle();
  if (existing) return existing.id;

  const { data, error } = await supabase
    .from("visits")
    .insert({ salon_id: salonId, client_id: clientId, appointment_id: appointmentId })
    .select("id")
    .single();
  if (error) {
    // Aynı anda iki tablet aynı müşteriyi açtıysa (uq_visits_open_client).
    if (error.code === "23505") {
      const { data: again } = await supabase
        .from("visits")
        .select("id")
        .eq("client_id", clientId)
        .eq("status", "open")
        .single();
      if (again) return again.id;
    }
    throw new Error(error.message);
  }
  return data.id;
}

export async function openVisitForClient(slug: string, clientId: string) {
  const { salon, supabase } = await ctx(slug);
  const visitId = await openVisit(supabase, salon.id, clientId, null);
  refresh(slug);
  redirect(adisyonUrl(visitId));
}

export async function openVisitFromAppointment(slug: string, appointmentId: string) {
  const { salon, supabase } = await ctx(slug);
  const { data: appt, error } = await supabase
    .from("appointments")
    .update({ status: "arrived" })
    .eq("id", appointmentId)
    .eq("salon_id", salon.id)
    .in("status", ["scheduled", "arrived"])
    .select("client_id")
    .single();
  if (error) throw new Error(error.message);
  const visitId = await openVisit(supabase, salon.id, appt.client_id, appointmentId);
  refresh(slug);
  redirect(adisyonUrl(visitId));
}

// Randevusuz gelen müşteri: telefon verildiyse aynı telefonlu müşteri
// tekrar kullanılır, yoksa yeni müşteri oluşturulur.
export async function openVisitNewClient(slug: string, formData: FormData) {
  const { salon, supabase } = await ctx(slug);
  const fullName = String(formData.get("full_name") ?? "").trim();
  const rawPhone = String(formData.get("phone") ?? "").trim();
  if (!fullName) redirect("/panel/gunluk?error=name");
  const phone = rawPhone ? normalizeTrPhone(rawPhone) : null;
  if (rawPhone && !phone) redirect("/panel/gunluk?error=phone");

  const clientId = await findOrCreateClient(supabase, salon.id, fullName, phone);

  const visitId = await openVisit(supabase, salon.id, clientId, null);
  refresh(slug);
  redirect(adisyonUrl(visitId));
}

export type AddItemResult = { ok: true } | { ok: false; error: string };

export async function addVisitItem(
  slug: string,
  visitId: string,
  input: { serviceId: string; employeeId: string; price: string; pin?: string },
): Promise<AddItemResult> {
  const { salon, supabase } = await ctx(slug);

  const price = parseMoney(input.price);
  if (price === null) return { ok: false, error: "Geçerli bir fiyat girin." };

  const [{ data: visit }, { data: service }, { data: employee }] = await Promise.all([
    supabase.from("visits").select("id, status").eq("id", visitId).eq("salon_id", salon.id).maybeSingle(),
    supabase
      .from("service_catalog")
      .select("id, name, default_price")
      .eq("id", input.serviceId)
      .eq("salon_id", salon.id)
      .maybeSingle(),
    supabase
      .from("employees")
      .select("id, pin_hash")
      .eq("id", input.employeeId)
      .eq("salon_id", salon.id)
      .eq("is_active", true)
      .maybeSingle(),
  ]);

  if (!visit || visit.status !== "open") return { ok: false, error: "Adisyon kapalı." };
  if (!service) return { ok: false, error: "İşlem bulunamadı." };
  if (!employee) return { ok: false, error: "Çalışan bulunamadı." };
  if (employee.pin_hash && !verifyPin(input.pin ?? "", employee.pin_hash)) {
    return { ok: false, error: "Çalışan PIN'i hatalı." };
  }

  // Sistem fiyatı istemciden değil, kayıttan alınır (indirim raporunun dayanağı).
  const { error } = await supabase.from("visit_items").insert({
    salon_id: salon.id,
    visit_id: visitId,
    service_id: service.id,
    service_name: service.name,
    employee_id: employee.id,
    system_price: service.default_price,
    staff_price: price,
  });
  if (error) return { ok: false, error: error.message };

  refresh(slug);
  return { ok: true };
}

export async function updateVisitItemPrice(slug: string, itemId: string, formData: FormData) {
  const { salon, supabase } = await ctx(slug);
  const price = parseMoney(formData.get("staff_price"));
  if (price === null) return;
  const { error } = await supabase
    .from("visit_items")
    .update({ staff_price: price, updated_at: new Date().toISOString() })
    .eq("id", itemId)
    .eq("salon_id", salon.id);
  if (error) throw new Error(error.message);
  refresh(slug);
}

export async function deleteVisitItem(slug: string, itemId: string) {
  const { salon, supabase } = await ctx(slug);
  const { error } = await supabase.from("visit_items").delete().eq("id", itemId).eq("salon_id", salon.id);
  if (error) throw new Error(error.message);
  refresh(slug);
}

export async function cancelVisit(slug: string, visitId: string) {
  const { salon, supabase } = await ctx(slug);
  const { data: visit, error } = await supabase
    .from("visits")
    .update({ status: "cancelled" })
    .eq("id", visitId)
    .eq("salon_id", salon.id)
    .eq("status", "open")
    .select("appointment_id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  // Randevudan açılmış adisyon iptal edilirse randevu tekrar "bekliyor"a döner.
  if (visit?.appointment_id) {
    await supabase.from("appointments").update({ status: "scheduled" }).eq("id", visit.appointment_id);
  }
  refresh(slug);
  redirect("/panel/gunluk");
}

const PAY_ERRORS: Record<string, string> = {
  visit_not_open: "Bu adisyon zaten kapatılmış.",
  payment_sum_mismatch: "Ödemelerin toplamı alınan tutara eşit değil.",
  invalid_total: "Alınan tutar geçersiz.",
};

export async function payVisit(slug: string, visitId: string, formData: FormData) {
  const { supabase } = await ctx(slug);
  const paidTotal = parseMoney(formData.get("paid_total"));
  const payments: PaymentInput[] = (["cash", "card", "transfer"] as const).map((method) => ({
    method,
    amount: parseMoney(formData.get(`pay_${method}`)) ?? 0,
  }));

  const back = `/panel/gunluk/kasa/${visitId}`;
  if (paidTotal === null) redirect(`${back}?error=${encodeURIComponent("Alınan tutarı girin.")}`);
  const invalid = validatePayments(paidTotal, payments);
  if (invalid) redirect(`${back}?error=${encodeURIComponent(invalid)}`);

  const { error } = await supabase.rpc("pay_visit", {
    p_visit_id: visitId,
    p_paid_total: paidTotal,
    p_payments: payments.filter((p) => p.amount > 0),
  });
  if (error) {
    const known = Object.keys(PAY_ERRORS).find((k) => error.message.includes(k));
    redirect(`${back}?error=${encodeURIComponent(known ? PAY_ERRORS[known] : error.message)}`);
  }

  refresh(slug);
  redirect(`/panel/gunluk/kasa?paid=${visitId}`);
}
