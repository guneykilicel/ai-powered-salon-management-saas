"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { TEMPLATE_KEYS, type TemplateKey } from "@/lib/content/schema";
import { getDefaultSiteContent, getDefaultServiceImages } from "@/lib/templates/default-content";
import { parseMoney } from "@/lib/money";
import { normalizeTrPhone } from "@/lib/phone";

const DEFAULT_SERVICES = ["Saç Kesimi", "Fön", "Saç Boyama"];

export async function createSalon(formData: FormData) {
  const supabase = await createClient();

  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  const templateId = String(formData.get("template_id") ?? "");

  if (!name || !slug || !TEMPLATE_KEYS.includes(templateId as never)) {
    throw new Error("Ad, slug ve şablon zorunludur.");
  }

  const { data: salon, error: salonError } = await supabase
    .from("salons")
    .insert({ name, slug, template_id: templateId, status: "trial" })
    .select("id")
    .single();

  if (salonError || !salon) {
    throw new Error(salonError?.message ?? "Salon oluşturulamadı.");
  }

  const rootDomain =
    process.env.NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN ?? "localhost:3000";

  const [domainResult, contentResult, servicesResult, wheelResult] =
    await Promise.all([
      supabase.from("salon_domains").insert({
        salon_id: salon.id,
        domain: `${slug}.${rootDomain}`,
        domain_type: "platform_subdomain",
        verification_status: "verified",
        is_primary: true,
      }),
      supabase.from("site_content").insert({
        salon_id: salon.id,
        content: getDefaultSiteContent(name, templateId as TemplateKey),
        theme: {
          primary_color: "#18181b",
          secondary_color: "#f4f4f5",
          font: "inter",
        },
      }),
      supabase.from("services").insert(
        DEFAULT_SERVICES.map((serviceName, index) => ({
          salon_id: salon.id,
          name: serviceName,
          price_text: "Fiyat için arayın",
          image_url: getDefaultServiceImages(templateId as TemplateKey)[index] ?? null,
          sort_order: index + 1,
        })),
      ),
      supabase.rpc("provision_salon_wheel_prizes", { p_salon_id: salon.id }),
    ]);

  for (const result of [domainResult, contentResult, servicesResult, wheelResult]) {
    if (result.error) {
      throw new Error(`Salon oluşturuldu ama kurulum tamamlanamadı: ${result.error.message}`);
    }
  }

  revalidatePath("/admin");
  redirect(`/admin/salons/${salon.id}`);
}

export async function updateSalonStatus(salonId: string, formData: FormData) {
  const supabase = await createClient();
  const status = String(formData.get("status") ?? "");

  const { error } = await supabase
    .from("salons")
    .update({ status })
    .eq("id", salonId);

  if (error) throw new Error(error.message);

  revalidatePath(`/admin/salons/${salonId}`);
  revalidatePath("/admin");
}

export async function assignSalonAdmin(salonId: string, formData: FormData) {
  const supabase = await createClient();
  const userId = String(formData.get("user_id") ?? "").trim();
  const role = String(formData.get("role") ?? "owner");

  if (!userId) {
    throw new Error("Kullanıcı UUID'si zorunludur.");
  }

  const { error } = await supabase
    .from("salon_admins")
    .insert({ salon_id: salonId, user_id: userId, role });

  if (error) throw new Error(error.message);

  revalidatePath(`/admin/salons/${salonId}`);
}

// ============ Meta reklam bağlantısı (docs/meta-reklam-plan.md, Faz 2.5) ============
// Yazma RLS ile yalnız platform admin'e açık (0010_meta_ads).

function refreshMeta(salonId: string) {
  revalidatePath(`/admin/salons/${salonId}`);
}

function parseOptionalNumber(raw: FormDataEntryValue | null): number | null {
  const s = String(raw ?? "").trim().replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n)) throw new Error(`Geçersiz sayı: ${s}`);
  return n;
}

export async function approveMetaAccount(salonId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("salon_meta_accounts")
    .update({ status: "connected", updated_at: new Date().toISOString() })
    .eq("salon_id", salonId)
    .eq("status", "pending");
  if (error) throw new Error(error.message);
  refreshMeta(salonId);
}

export async function updateMetaSettings(salonId: string, formData: FormData) {
  const supabase = await createClient();
  const budget = parseMoney(formData.get("daily_budget_cap"));
  const radius = parseOptionalNumber(formData.get("target_radius_km"));
  const rawPhone = String(formData.get("whatsapp_number") ?? "").trim();
  const whatsapp = rawPhone ? normalizeTrPhone(rawPhone) : null;
  if (!budget || budget <= 0) throw new Error("Günlük bütçe tavanı sıfırdan büyük olmalı.");
  if (rawPhone && !whatsapp) throw new Error("WhatsApp numarası geçersiz.");

  const { error } = await supabase
    .from("salon_meta_accounts")
    .update({
      daily_budget_cap: budget,
      target_lat: parseOptionalNumber(formData.get("target_lat")),
      target_lng: parseOptionalNumber(formData.get("target_lng")),
      target_radius_km: radius ?? 5,
      whatsapp_number: whatsapp,
      updated_at: new Date().toISOString(),
    })
    .eq("salon_id", salonId);
  if (error) throw new Error(error.message);
  refreshMeta(salonId);
}

export async function removeMetaAccount(salonId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("salon_meta_accounts").delete().eq("salon_id", salonId);
  if (error) throw new Error(error.message);
  refreshMeta(salonId);
}
