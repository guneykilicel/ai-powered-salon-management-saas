"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TEMPLATE_KEYS, type TemplateKey } from "@/lib/content/schema";
import { validateSlug } from "@/lib/onboarding/slug";
import { getDefaultSiteContent, getDefaultServiceImages } from "@/lib/templates/default-content";

export type CreateSalonState = { error?: string };

const ERROR_MESSAGES: Record<string, string> = {
  not_authenticated: "Oturumunuz sona ermiş, lütfen tekrar giriş yapın.",
  invalid_name: "Salon adı zorunludur ve 120 karakteri geçemez.",
  invalid_slug: "Adres sadece küçük harf, rakam ve tire içerebilir.",
  slug_reserved: "Bu adres sistem tarafından kullanılıyor, başka bir tane seçin.",
  slug_taken: "Bu adres zaten alınmış, başka bir tane deneyin.",
  invalid_template: "Geçerli bir şablon seçin.",
};

export async function createSalonSelfService(
  _prevState: CreateSalonState,
  formData: FormData,
): Promise<CreateSalonState> {
  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  const templateId = String(formData.get("template_id") ?? "");

  if (!name || name.length > 120) {
    return { error: ERROR_MESSAGES.invalid_name };
  }
  const slugError = validateSlug(slug);
  if (slugError) {
    return { error: slugError };
  }
  if (!TEMPLATE_KEYS.includes(templateId as (typeof TEMPLATE_KEYS)[number])) {
    return { error: ERROR_MESSAGES.invalid_template };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: ERROR_MESSAGES.not_authenticated };
  }

  const rootDomain =
    process.env.NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN ?? "localhost:3000";

  const { data: salon, error } = await supabase.rpc("create_salon_self_service", {
    p_name: name,
    p_slug: slug,
    p_template_id: templateId,
    p_root_domain: rootDomain,
  });

  if (error) {
    return {
      error: ERROR_MESSAGES[error.message] ?? "Salon oluşturulamadı, tekrar deneyin.",
    };
  }

  // Yeni salon_admins satırı eklendi ama oturumun JWT'sindeki admin_salon_ids
  // hâlâ eski — token mint anında enjekte edildiği için (custom_access_token_hook).
  // Aşağıdaki site_content/services UPDATE'leri RLS (site_content_admin_write)
  // altında bu yeni salonu görebilmek için de bu tazelemeye ihtiyaç duyuyor —
  // sırası önemli: refreshSession() içerik güncellemelerinden ÖNCE çalışmalı,
  // yoksa RLS eski JWT'yle 0 satır güncelleyip sessizce no-op olur.
  await supabase.auth.refreshSession();

  // RPC salonu genel/boş içerikle oluşturuyor — burada şablona uygun örnek
  // görsel/metinlerle dolduruyoruz. Bu adım en kötü ihtimalle başarısız olsa
  // bile salon zaten oluşturulmuş ve kullanılabilir durumda, bu yüzden hatayı
  // akışı bozmadan yutuyoruz (ama loglayarak — tamamen sessiz olursa gelecekte
  // aynı hatayı fark etmek zorlaşır).
  try {
    const key = templateId as TemplateKey;
    const defaultServiceImages = getDefaultServiceImages(key);
    const results = await Promise.all([
      supabase
        .from("site_content")
        .update({ content: getDefaultSiteContent(name, key) })
        .eq("salon_id", salon.id),
      ...defaultServiceImages.map((imageUrl, index) =>
        supabase
          .from("services")
          .update({ image_url: imageUrl })
          .eq("salon_id", salon.id)
          .eq("sort_order", index + 1),
      ),
    ]);
    for (const r of results) {
      if (r.error) console.error("Varsayılan içerik doldurma hatası:", r.error.message);
    }
  } catch (e) {
    console.error("Varsayılan içerik doldurma hatası:", e);
  }

  const protocol = rootDomain.startsWith("localhost") ? "http" : "https";
  redirect(`${protocol}://${slug}.${rootDomain}/panel`);
}
