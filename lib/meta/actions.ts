"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPanelSalon } from "@/lib/panel/salon";
import { getPanelAccess } from "@/lib/panel/tablet-mode";
import { normalizeAdAccountId, verifyAccess } from "./accounts";

const BAGLAN = "/panel/reklam/baglan";

// Kuaförün "Kontrol et" düğmesi: platform token'ının hesaba ve sayfaya gerçekten
// erişip erişmediğini Meta'ya sorar. Erişim varsa kayıt "pending" olur ve
// platform admin onayını bekler — token platform sahibinin başka hesaplarına da
// eriştiği için kuaför yalnız numara yazarak yabancı bir hesabı bağlayamamalı.
export async function connectMetaAccount(slug: string, formData: FormData) {
  const salon = await getPanelSalon(slug);
  const access = await getPanelAccess(salon.id);
  if (!access.ownerUnlocked) throw new Error("Yönetici kilidi kapalı");

  const adAccountId = normalizeAdAccountId(String(formData.get("ad_account_id") ?? ""));
  const pageId = String(formData.get("page_id") ?? "").trim();
  if (!adAccountId || !/^[0-9]{5,20}$/.test(pageId)) redirect(`${BAGLAN}?error=invalid_id`);

  // Service-role: tabloya yazma kuaföre RLS ile kapalı; yetkiyi yukarıda
  // salon sahibi kontrolüyle, hesabı da aşağıda Meta'ya sorarak doğruluyoruz.
  const admin = createAdminClient();
  const { data: owner } = await admin
    .from("salon_meta_accounts")
    .select("salon_id")
    .eq("ad_account_id", adAccountId)
    .maybeSingle();
  if (owner && owner.salon_id !== salon.id) redirect(`${BAGLAN}?error=taken`);

  const result = await verifyAccess(adAccountId, pageId);
  if (!result.ok) redirect(`${BAGLAN}?error=${result.reason}`);

  const { data: current } = await admin
    .from("salon_meta_accounts")
    .select("ad_account_id, page_id, status")
    .eq("salon_id", salon.id)
    .maybeSingle();
  // Onaylı bağlantıda aynı hesap/sayfa yeniden kontrol edilirse onay korunur;
  // hesap ya da sayfa değiştiyse yeniden onay gerekir.
  const keepConnected =
    current?.status !== "pending" &&
    current?.ad_account_id === adAccountId &&
    current?.page_id === pageId;
  const now = new Date().toISOString();

  const { error } = await admin.from("salon_meta_accounts").upsert({
    salon_id: salon.id,
    ad_account_id: adAccountId,
    page_id: pageId,
    currency: result.access.adAccount.currency,
    timezone: result.access.adAccount.timezone,
    status: keepConnected ? "connected" : "pending",
    last_checked_at: now,
    updated_at: now,
  });
  if (error?.code === "23505") redirect(`${BAGLAN}?error=taken`);
  if (error) throw new Error(error.message);

  revalidatePath(`/${slug}/panel/reklam`, "layout");
  redirect("/panel/reklam?saved=1");
}
