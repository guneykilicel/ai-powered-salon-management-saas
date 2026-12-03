import { createAdminClient } from "@/lib/supabase/admin";
import { SiteContentSchema } from "@/lib/content/schema";

export type SalonImage = { url: string; label: string };

// Reklamda kullanılabilecek salon görselleri: sitedeki ana görsel, hakkımızda,
// galeri, öncesi/sonrası ve hizmet görselleri. AI yalnız bu listeden seçebilir
// (rastgele bir URL'yi reklama koyamaz).
export async function getSalonImages(salonId: string): Promise<SalonImage[]> {
  const admin = createAdminClient();
  const [{ data: site }, { data: services }] = await Promise.all([
    admin.from("site_content").select("content").eq("salon_id", salonId).maybeSingle(),
    admin.from("services").select("name, image_url").eq("salon_id", salonId).order("sort_order"),
  ]);

  const images: SalonImage[] = [];
  const parsed = SiteContentSchema.safeParse(site?.content);
  if (parsed.success) {
    const c = parsed.data;
    if (c.hero.image_url) images.push({ url: c.hero.image_url, label: "Sitenin ana görseli" });
    if (c.about.image_url) images.push({ url: c.about.image_url, label: "Hakkımızda görseli" });
    c.gallery.image_urls.forEach((url, i) => images.push({ url, label: `Galeri ${i + 1}` }));
    c.before_after?.items.forEach((item, i) => images.push({ url: item.after_url, label: `Öncesi/sonrası ${i + 1} (sonrası)` }));
  }
  for (const s of services ?? []) {
    if (s.image_url) images.push({ url: s.image_url, label: `Hizmet: ${s.name}` });
  }

  const seen = new Set<string>();
  return images.filter((img) => !seen.has(img.url) && seen.add(img.url));
}
