"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { getPanelAccess } from "@/lib/panel/tablet-mode";
import { hashPin, isValidPin } from "@/lib/panel/pin";
import { parseMoney } from "@/lib/money";
import type { Json } from "@/lib/supabase/database.types";

// Bu dosyadaki tüm action'lar sahip ayarları (Randevu kartı + Yönetim >
// Çalışanlar). Tablet modunda kilit açılmamışsa reddedilir — sayfa zaten
// (owner) layout'unda korunuyor ama action'lar doğrudan da çağrılabilir.
async function requireOwner(slug: string) {
  const salon = await getPanelSalon(slug);
  const access = await getPanelAccess(salon.id);
  if (!access.ownerUnlocked) throw new Error("Yönetici kilidi kapalı");
  return { salon, supabase: await createClient() };
}

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

// ============ Çalışanlar ============
function employeeFields(formData: FormData) {
  return {
    full_name: text(formData, "full_name"),
    title: text(formData, "title") || null,
    phone: text(formData, "phone") || null,
    monthly_salary: parseMoney(formData.get("monthly_salary")) ?? 0,
    accepts_online: formData.get("accepts_online") === "on",
    is_active: formData.get("is_active") === "on",
    color: text(formData, "color") || "#a1a1aa",
  };
}

// PIN alanı boşsa dokunulmaz; "sil" işaretliyse kaldırılır.
function employeePinPatch(formData: FormData): { pin_hash?: string | null } {
  if (formData.get("clear_pin") === "on") return { pin_hash: null };
  const pin = text(formData, "pin");
  if (!pin) return {};
  if (!isValidPin(pin)) throw new Error("Çalışan PIN'i 4-6 haneli rakam olmalı");
  return { pin_hash: hashPin(pin) };
}

export async function createEmployee(slug: string, formData: FormData) {
  const { salon, supabase } = await requireOwner(slug);
  const { count } = await supabase
    .from("employees")
    .select("id", { count: "exact", head: true })
    .eq("salon_id", salon.id);
  const { error } = await supabase.from("employees").insert({
    salon_id: salon.id,
    ...employeeFields(formData),
    is_active: true,
    ...employeePinPatch(formData),
    sort_order: (count ?? 0) + 1,
  });
  check(error);
  revalidatePath(`/${slug}/panel`, "layout");
}

export async function updateEmployee(slug: string, employeeId: string, formData: FormData) {
  const { salon, supabase } = await requireOwner(slug);
  const { error } = await supabase
    .from("employees")
    .update({ ...employeeFields(formData), ...employeePinPatch(formData) })
    .eq("id", employeeId)
    .eq("salon_id", salon.id);
  check(error);
  revalidatePath(`/${slug}/panel`, "layout");
}

// ============ İşlemler (service_catalog) ============
function serviceFields(formData: FormData) {
  return {
    name: text(formData, "name"),
    default_price: parseMoney(formData.get("default_price")),
    duration_min: Math.min(600, Math.max(5, Number(formData.get("duration_min")) || 30)),
    show_online: formData.get("show_online") === "on",
    is_active: formData.get("is_active") === "on",
    sort_order: Number(formData.get("sort_order")) || 0,
  };
}

export async function createCatalogService(slug: string, formData: FormData) {
  const { salon, supabase } = await requireOwner(slug);
  const { error } = await supabase
    .from("service_catalog")
    .insert({ salon_id: salon.id, ...serviceFields(formData), is_active: true });
  check(error);
  revalidatePath(`/${slug}/panel`, "layout");
}

export async function updateCatalogService(slug: string, serviceId: string, formData: FormData) {
  const { salon, supabase } = await requireOwner(slug);
  const { error } = await supabase
    .from("service_catalog")
    .update(serviceFields(formData))
    .eq("id", serviceId)
    .eq("salon_id", salon.id);
  check(error);
  revalidatePath(`/${slug}/panel`, "layout");
}

// Geçmiş adisyon kalemleri işlem adını snapshot olarak tuttuğu için silmek
// raporları bozmaz; randevulardaki bağlantı ise kalkar.
export async function deleteCatalogService(slug: string, serviceId: string) {
  const { salon, supabase } = await requireOwner(slug);
  const { error } = await supabase
    .from("service_catalog")
    .delete()
    .eq("id", serviceId)
    .eq("salon_id", salon.id);
  check(error);
  revalidatePath(`/${slug}/panel`, "layout");
}

// ============ Randevu ayarları ============
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function updateBookingSettings(slug: string, formData: FormData) {
  const { salon, supabase } = await requireOwner(slug);

  const workingHours: Record<string, { open: string; close: string } | null> = {};
  for (let day = 1; day <= 7; day++) {
    const open = text(formData, `open_${day}`);
    const close = text(formData, `close_${day}`);
    const isOpen = formData.get(`is_open_${day}`) === "on";
    workingHours[day] =
      isOpen && TIME_RE.test(open) && TIME_RE.test(close) && open < close
        ? { open, close }
        : null;
  }

  const { error } = await supabase
    .from("booking_settings")
    .upsert({
      salon_id: salon.id,
      online_enabled: formData.get("online_enabled") === "on",
      slot_minutes: Number(formData.get("slot_minutes")) || 30,
      min_notice_minutes: Math.max(0, Number(formData.get("min_notice_minutes")) || 0),
      max_days_ahead: Math.min(365, Math.max(1, Number(formData.get("max_days_ahead")) || 30)),
      working_hours: workingHours as NonNullable<Json>,
      updated_at: new Date().toISOString(),
    });
  check(error);
  revalidatePath(`/${slug}/panel`, "layout");
}

export async function addClosedDate(slug: string, formData: FormData) {
  const { salon, supabase } = await requireOwner(slug);
  const date = text(formData, "date");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Geçersiz tarih");
  const { error } = await supabase.from("closed_dates").insert({
    salon_id: salon.id,
    date,
    employee_id: text(formData, "employee_id") || null,
    reason: text(formData, "reason") || null,
  });
  // Aynı gün iki kez eklenirse sessizce yok say.
  if (error && error.code !== "23505") throw new Error(error.message);
  revalidatePath(`/${slug}/panel`, "layout");
}

export async function deleteClosedDate(slug: string, id: string) {
  const { salon, supabase } = await requireOwner(slug);
  const { error } = await supabase
    .from("closed_dates")
    .delete()
    .eq("id", id)
    .eq("salon_id", salon.id);
  check(error);
  revalidatePath(`/${slug}/panel`, "layout");
}
