"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { normalizeTrPhone } from "@/lib/phone";

export async function createClientAction(slug: string, formData: FormData) {
  const salon = await getPanelSalon(slug);
  const supabase = await createClient();

  const fullName = String(formData.get("full_name") ?? "").trim();
  if (!fullName) redirect("/panel/gunluk/musteriler?error=name");

  const rawPhone = String(formData.get("phone") ?? "").trim();
  const phone = rawPhone ? normalizeTrPhone(rawPhone) : null;
  if (rawPhone && !phone) redirect("/panel/gunluk/musteriler?error=phone");

  if (phone) {
    const { data: existing } = await supabase
      .from("clients")
      .select("id")
      .eq("salon_id", salon.id)
      .eq("phone", phone)
      .maybeSingle();
    if (existing) redirect("/panel/gunluk/musteriler?error=phone_taken");
  }

  const note = String(formData.get("note") ?? "").trim() || null;

  const { error } = await supabase.from("clients").insert({ salon_id: salon.id, full_name: fullName, phone, note });
  if (error) {
    // Aynı telefonlu müşteri eşzamanlı eklendiyse (uq_clients_salon_phone).
    if (error.code === "23505") redirect("/panel/gunluk/musteriler?error=phone_taken");
    throw new Error(error.message);
  }
  revalidatePath(`/${slug}/panel/gunluk`, "layout");
  redirect("/panel/gunluk/musteriler?saved=1");
}

export async function updateClient(slug: string, clientId: string, formData: FormData) {
  const salon = await getPanelSalon(slug);
  const supabase = await createClient();

  const fullName = String(formData.get("full_name") ?? "").trim();
  if (!fullName) redirect("/panel/gunluk/musteriler?error=name");

  const rawPhone = String(formData.get("phone") ?? "").trim();
  const phone = rawPhone ? normalizeTrPhone(rawPhone) : null;
  if (rawPhone && !phone) redirect("/panel/gunluk/musteriler?error=phone");

  const note = String(formData.get("note") ?? "").trim() || null;

  const { error } = await supabase
    .from("clients")
    .update({ full_name: fullName, phone, note })
    .eq("id", clientId)
    .eq("salon_id", salon.id);

  if (error) {
    // Telefon başka bir müşteride zaten kayıtlıysa (uq_clients_salon_phone).
    if (error.code === "23505") redirect("/panel/gunluk/musteriler?error=phone_taken");
    throw new Error(error.message);
  }

  revalidatePath(`/${slug}/panel/gunluk`, "layout");
}
