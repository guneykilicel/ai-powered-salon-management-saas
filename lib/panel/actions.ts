"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteContentSchema, ThemeSchema, TEMPLATE_KEYS } from "@/lib/content/schema";

export async function updateSiteContent(
  salonId: string,
  slug: string,
  formData: FormData,
) {
  const supabase = await createClient();

  const galleryUrls = String(formData.get("gallery_image_urls") ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  const workingHours = String(formData.get("working_hours") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [day, ...rest] = line.split(":");
      return { day: day.trim(), hours: rest.join(":").trim() };
    });

  const heroVideoUrls = String(formData.get("hero_video_urls") ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);

  const galleryVideoUrls = String(formData.get("gallery_video_urls") ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);

  const testimonialItems = String(formData.get("testimonials_lines") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, quote, rating] = line.split("|").map((s) => s.trim());
      const ratingNum = Number(rating);
      return {
        name: name ?? "",
        quote: quote ?? "",
        rating: rating && !Number.isNaN(ratingNum) ? ratingNum : undefined,
      };
    });

  const statItems = String(formData.get("stats_lines") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [value, label] = line.split("|").map((s) => s.trim());
      return { value: value ?? "", label: label ?? "" };
    });

  function parseJsonArray(fieldName: string): unknown[] {
    const raw = String(formData.get(fieldName) ?? "");
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  const teamItems = parseJsonArray("team_json");
  const beforeAfterItems = parseJsonArray("before_after_json");

  const content = {
    version: 1 as const,
    hero: {
      headline: String(formData.get("hero_headline") ?? ""),
      subheadline: String(formData.get("hero_subheadline") ?? "") || undefined,
      cta_label: String(formData.get("hero_cta_label") ?? "Hizmetlerimiz"),
      image_url: String(formData.get("hero_image_url") ?? "") || undefined,
      video_urls: heroVideoUrls.length > 0 ? heroVideoUrls : undefined,
    },
    about: {
      title: String(formData.get("about_title") ?? ""),
      body: String(formData.get("about_body") ?? ""),
      image_url: String(formData.get("about_image_url") ?? "") || undefined,
      video_url: String(formData.get("about_video_url") ?? "") || undefined,
    },
    gallery: {
      title: String(formData.get("gallery_title") ?? "Galeri"),
      image_urls: galleryUrls,
      video_urls: galleryVideoUrls.length > 0 ? galleryVideoUrls : undefined,
    },
    contact: {
      address: String(formData.get("contact_address") ?? ""),
      phone: String(formData.get("contact_phone") ?? ""),
      whatsapp: String(formData.get("contact_whatsapp") ?? "") || undefined,
      instagram: String(formData.get("contact_instagram") ?? "") || undefined,
      map_embed_url:
        String(formData.get("contact_map_embed_url") ?? "") || undefined,
      working_hours: workingHours,
    },
    testimonials: {
      title: String(formData.get("testimonials_title") ?? "Müşteri Yorumları"),
      items: testimonialItems,
    },
    team: {
      title: String(formData.get("team_title") ?? "Ekibimiz"),
      items: teamItems,
    },
    stats: {
      items: statItems,
    },
    before_after: {
      title: String(formData.get("before_after_title") ?? "Öncesi / Sonrası"),
      items: beforeAfterItems,
    },
  };

  const contentParsed = SiteContentSchema.safeParse(content);
  if (!contentParsed.success) {
    throw new Error(
      `İçerik doğrulanamadı: ${contentParsed.error.issues.map((i) => i.message).join(", ")}`,
    );
  }

  const themeParsed = ThemeSchema.safeParse({
    primary_color: String(formData.get("primary_color") ?? ""),
    secondary_color: String(formData.get("secondary_color") ?? ""),
    font: String(formData.get("font") ?? "inter"),
  });
  if (!themeParsed.success) {
    throw new Error("Tema renkleri geçerli hex kod olmalı (#rrggbb).");
  }

  const logoUrl = String(formData.get("logo_url") ?? "").trim();

  const { error } = await supabase
    .from("site_content")
    .update({
      content: contentParsed.data,
      theme: themeParsed.data,
      logo_url: logoUrl || null,
      updated_at: new Date().toISOString(),
    })
    .eq("salon_id", salonId);

  if (error) throw new Error(error.message);

  revalidatePath(`/${slug}`);
  revalidatePath(`/${slug}/panel/icerik`);
  // redirect() tarayıcının gördüğü gerçek yolu kullanmalı — proxy.ts "/panel/icerik"
  // isteklerini dahili olarak "/{slug}/panel/icerik"'e rewrite ediyor, bu yüzden
  // revalidatePath'ten farklı olarak buraya slug ön eki eklenmemeli.
  redirect(`/panel/icerik?saved=1`);
}

export async function updateSalonTemplate(
  salonId: string,
  slug: string,
  formData: FormData,
) {
  const supabase = await createClient();

  const templateId = String(formData.get("template_id") ?? "");
  if (!TEMPLATE_KEYS.includes(templateId as (typeof TEMPLATE_KEYS)[number])) {
    throw new Error("Geçersiz şablon seçimi.");
  }

  const { error } = await supabase
    .from("salons")
    .update({ template_id: templateId })
    .eq("id", salonId);

  if (error) throw new Error(error.message);

  revalidatePath(`/${slug}`);
  revalidatePath(`/${slug}/panel/icerik`);
}

export async function createService(
  salonId: string,
  slug: string,
  formData: FormData,
) {
  const supabase = await createClient();

  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("Hizmet adı zorunludur.");

  const { error } = await supabase.from("services").insert({
    salon_id: salonId,
    name,
    description: String(formData.get("description") ?? "") || null,
    price_text: String(formData.get("price_text") ?? "") || null,
    image_url: String(formData.get("image_url") ?? "") || null,
    sort_order: Number(formData.get("sort_order") ?? 0),
  });

  if (error) throw new Error(error.message);

  revalidatePath(`/${slug}`);
  revalidatePath(`/${slug}/panel/hizmetler`);
}

export async function updateService(
  serviceId: string,
  slug: string,
  formData: FormData,
) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("services")
    .update({
      name: String(formData.get("name") ?? "").trim(),
      description: String(formData.get("description") ?? "") || null,
      price_text: String(formData.get("price_text") ?? "") || null,
      image_url: String(formData.get("image_url") ?? "") || null,
      sort_order: Number(formData.get("sort_order") ?? 0),
      is_active: formData.get("is_active") === "on",
    })
    .eq("id", serviceId);

  if (error) throw new Error(error.message);

  revalidatePath(`/${slug}`);
  revalidatePath(`/${slug}/panel/hizmetler`);
}

export async function deleteService(serviceId: string, slug: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("services").delete().eq("id", serviceId);
  if (error) throw new Error(error.message);

  revalidatePath(`/${slug}`);
  revalidatePath(`/${slug}/panel/hizmetler`);
}
