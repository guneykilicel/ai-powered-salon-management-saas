"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { hashPin, isValidPin, verifyPin } from "@/lib/panel/pin";
import {
  clearOwnerUnlock,
  clearTabletMode,
  getPanelAccess,
  setOwnerUnlock,
  setTabletMode,
} from "@/lib/panel/tablet-mode";

const MAX_FAILED = 5;
const LOCK_MINUTES = 5;

// Sahip PIN'ini doğrular; art arda hatalı denemelerde girişi kısa süre kilitler.
// Döner: "ok" | "wrong" | "locked" | "no_pin"
async function checkOwnerPin(salonId: string, pin: string) {
  const supabase = await createClient();
  const { data: sec } = await supabase
    .from("salon_security")
    .select("owner_pin_hash, pin_failed_count, pin_locked_until")
    .eq("salon_id", salonId)
    .maybeSingle();

  if (!sec?.owner_pin_hash) return "no_pin" as const;
  if (sec.pin_locked_until && new Date(sec.pin_locked_until) > new Date()) {
    return "locked" as const;
  }

  if (verifyPin(pin, sec.owner_pin_hash)) {
    if (sec.pin_failed_count > 0) {
      await supabase
        .from("salon_security")
        .update({ pin_failed_count: 0, pin_locked_until: null })
        .eq("salon_id", salonId);
    }
    return "ok" as const;
  }

  const failed = sec.pin_failed_count + 1;
  const lock = failed >= MAX_FAILED;
  await supabase
    .from("salon_security")
    .update({
      pin_failed_count: lock ? 0 : failed,
      pin_locked_until: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : null,
    })
    .eq("salon_id", salonId);
  return lock ? ("locked" as const) : ("wrong" as const);
}

export async function setOwnerPin(slug: string, formData: FormData) {
  const salon = await getPanelSalon(slug);
  const access = await getPanelAccess(salon.id);
  if (!access.ownerUnlocked) redirect("/panel/kilit");

  const pin = String(formData.get("pin") ?? "");
  const confirm = String(formData.get("pin_confirm") ?? "");
  if (!isValidPin(pin)) redirect("/panel/yonetim/guvenlik?error=invalid");
  if (pin !== confirm) redirect("/panel/yonetim/guvenlik?error=mismatch");

  const supabase = await createClient();
  const { error } = await supabase
    .from("salon_security")
    .upsert({
      salon_id: salon.id,
      owner_pin_hash: hashPin(pin),
      pin_failed_count: 0,
      pin_locked_until: null,
      updated_at: new Date().toISOString(),
    });
  if (error) throw new Error(error.message);

  redirect("/panel/yonetim/guvenlik?saved=1");
}

export async function enableTabletMode(slug: string) {
  const salon = await getPanelSalon(slug);
  const supabase = await createClient();
  const { data: sec } = await supabase
    .from("salon_security")
    .select("owner_pin_hash")
    .eq("salon_id", salon.id)
    .maybeSingle();
  if (!sec?.owner_pin_hash) redirect("/panel/yonetim/guvenlik?error=no_pin");

  await setTabletMode(salon.id);
  redirect("/panel/gunluk");
}

export async function unlockWithPin(slug: string, formData: FormData) {
  const salon = await getPanelSalon(slug);
  const result = await checkOwnerPin(salon.id, String(formData.get("pin") ?? ""));
  if (result !== "ok") redirect(`/panel/kilit?error=${result}`);

  await setOwnerUnlock(salon.id);
  redirect("/panel");
}

export async function exitTabletMode(slug: string, formData: FormData) {
  const salon = await getPanelSalon(slug);
  const result = await checkOwnerPin(salon.id, String(formData.get("pin") ?? ""));
  if (result !== "ok") redirect(`/panel/kilit?error=${result}`);

  await clearTabletMode();
  redirect("/panel");
}

export async function lockNow() {
  await clearOwnerUnlock();
  redirect("/panel/gunluk");
}

// ============ Üst menüdeki tablet modu düğmesi ============
// Pencereden useActionState ile çağrılır: hata durumunda mesaj döner,
// başarıda yönlendirir. PIN, Yönetim → Güvenlik'teki sahip PIN'iyle aynı.
export type TabletDialogState = { error: string | null };

const PIN_ERRORS: Record<string, string> = {
  wrong: "PIN hatalı.",
  locked: "Çok fazla hatalı deneme. Birkaç dakika sonra tekrar deneyin.",
  no_pin: "Sahip PIN'i tanımlı değil.",
};

export async function enterTabletMode(
  slug: string,
  _prev: TabletDialogState,
  formData: FormData,
): Promise<TabletDialogState> {
  const salon = await getPanelSalon(slug);
  const access = await getPanelAccess(salon.id);
  if (access.tabletMode) redirect("/panel/gunluk");
  if (!access.ownerUnlocked) return { error: "Yönetici kilidi kapalı." };

  const supabase = await createClient();
  const { data: sec } = await supabase
    .from("salon_security")
    .select("owner_pin_hash")
    .eq("salon_id", salon.id)
    .maybeSingle();

  // PIN yoksa bu pencerede oluşturulur.
  if (!sec?.owner_pin_hash) {
    const pin = String(formData.get("pin") ?? "");
    const confirm = String(formData.get("pin_confirm") ?? "");
    if (!isValidPin(pin)) return { error: "PIN 4-6 haneli rakamlardan oluşmalı." };
    if (pin !== confirm) return { error: "PIN'ler birbiriyle eşleşmiyor." };
    const { error } = await supabase.from("salon_security").upsert({
      salon_id: salon.id,
      owner_pin_hash: hashPin(pin),
      pin_failed_count: 0,
      pin_locked_until: null,
      updated_at: new Date().toISOString(),
    });
    if (error) return { error: error.message };
  }

  await setTabletMode(salon.id);
  redirect("/panel/gunluk");
}

export async function leaveTabletMode(
  slug: string,
  _prev: TabletDialogState,
  formData: FormData,
): Promise<TabletDialogState> {
  const salon = await getPanelSalon(slug);
  const result = await checkOwnerPin(salon.id, String(formData.get("pin") ?? ""));
  if (result !== "ok") return { error: PIN_ERRORS[result] };

  await clearTabletMode();
  redirect("/panel");
}
