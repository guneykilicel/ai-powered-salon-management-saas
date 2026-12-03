import type { TemplateKey, SiteContent } from "@/lib/content/schema";
import { DEFAULT_IMAGES } from "@/lib/templates/default-images";

// Yeni salon oluşturulduğunda site_content'i tamamen boş bırakmak yerine,
// seçilen şablona uygun örnek görsel + metinlerle önceden doldurur — salon
// "boş" değil "dolu" açılsın diye. Salon sahibi panelden istediği zaman
// kendi görsel/metniyle değiştirebilir veya kaldırabilir.
export function getDefaultSiteContent(salonName: string, templateId: TemplateKey): SiteContent {
  const contact: SiteContent["contact"] = { address: "", phone: "", working_hours: [] };
  const aboutBody = "Salonumuz hakkında yakında burada bilgi olacak.";

  // Jenerik, gerçek kişi izlenimi vermeyen örnek istatistik/yorum metinleri —
  // salon "boş" değil "dolu" açılsın diye, aboutBody ile aynı placeholder tonda.
  const stats: SiteContent["stats"] = {
    items: [
      { value: "10+", label: "Yıl Deneyim" },
      { value: "1000+", label: "Mutlu Müşteri" },
    ],
  };
  const testimonials: SiteContent["testimonials"] = {
    title: "Müşteri Yorumları",
    items: [
      { name: "Bir Müşterimiz", quote: "Çok memnun kaldım, kesinlikle tavsiye ederim.", rating: 5 },
      { name: "Bir Müşterimiz", quote: "İlgili ve profesyonel bir ekip.", rating: 5 },
    ],
  };
  const team: SiteContent["team"] = { title: "Ekibimiz", items: [] };
  const beforeAfter: SiteContent["before_after"] = { title: "Öncesi / Sonrası", items: [] };

  switch (templateId) {
    case "vibrant-gradient":
      return {
        version: 1,
        hero: {
          headline: salonName,
          subheadline: "Enerjinizi yansıtan bir görünüm için buradayız.",
          cta_label: "Hizmetlerimiz",
          image_url: DEFAULT_IMAGES.heroSalonInterior2,
        },
        about: { title: "Hakkımızda", body: aboutBody, image_url: DEFAULT_IMAGES.aboutCuttingHaircuts2 },
        gallery: {
          title: "Galeri",
          image_urls: [DEFAULT_IMAGES.galleryNailSalon, DEFAULT_IMAGES.gallerySalonSinks],
        },
        contact,
        stats,
        testimonials,
        team,
        before_after: beforeAfter,
      };
    case "luxury-noir":
      return {
        version: 1,
        hero: {
          headline: salonName,
          subheadline: "Zamansız bir zarafet deneyimi.",
          cta_label: "Hizmetlerimiz",
          image_url: DEFAULT_IMAGES.heroBarbershop1,
        },
        about: { title: "Hakkımızda", body: aboutBody, image_url: DEFAULT_IMAGES.aboutHairdresserCutting1 },
        gallery: {
          title: "Galeri",
          image_urls: [DEFAULT_IMAGES.gallerySalonSinks, DEFAULT_IMAGES.galleryNailSalon],
        },
        contact,
        stats,
        testimonials,
        team,
        before_after: beforeAfter,
      };
    case "dramatic-editorial":
      return {
        version: 1,
        hero: {
          headline: salonName,
          subheadline: "Cesur bir tarz için buradayız.",
          cta_label: "Hizmetlerimiz",
          image_url: DEFAULT_IMAGES.heroSalonInterior1,
        },
        about: { title: "Hakkımızda", body: aboutBody, image_url: DEFAULT_IMAGES.aboutCuttingHaircuts2 },
        gallery: {
          title: "Galeri",
          image_urls: [DEFAULT_IMAGES.gallerySpa1, DEFAULT_IMAGES.galleryNailSalon],
        },
        contact,
        stats,
        testimonials,
        team,
        before_after: beforeAfter,
      };
    case "editorial-bold":
      return {
        version: 1,
        hero: {
          headline: salonName,
          subheadline: "Modern ve minimal bir deneyim.",
          cta_label: "Hizmetlerimiz",
          image_url: DEFAULT_IMAGES.heroSalonInterior1,
        },
        about: { title: "Hakkımızda", body: aboutBody, image_url: DEFAULT_IMAGES.aboutHairdresserCutting1 },
        gallery: {
          title: "Galeri",
          image_urls: [DEFAULT_IMAGES.gallerySalonSinks, DEFAULT_IMAGES.gallerySpa2],
        },
        contact,
        stats,
        testimonials,
        team,
        before_after: beforeAfter,
      };
    case "spa-wellness":
      return {
        version: 1,
        hero: {
          headline: salonName,
          subheadline: "Kendinize zaman ayırın.",
          cta_label: "Hizmetlerimiz",
          image_url: DEFAULT_IMAGES.gallerySpa1,
        },
        about: { title: "Hakkımızda", body: aboutBody, image_url: DEFAULT_IMAGES.gallerySpa2 },
        gallery: {
          title: "Galeri",
          image_urls: [DEFAULT_IMAGES.galleryNailSalon, DEFAULT_IMAGES.gallerySalonSinks],
        },
        contact,
        stats,
        testimonials,
        team,
        before_after: beforeAfter,
      };
  }
}

// DEFAULT_SERVICES (Saç Kesimi, Fön, Saç Boyama — bkz. lib/admin/actions.ts /
// create_salon_self_service RPC) için şablona uygun örnek fotoğraflar, sort_order
// sırasıyla eşleşecek şekilde.
export function getDefaultServiceImages(templateId: TemplateKey): string[] {
  switch (templateId) {
    case "vibrant-gradient":
      return [DEFAULT_IMAGES.aboutCuttingHaircuts2, DEFAULT_IMAGES.heroSalonInterior2, DEFAULT_IMAGES.galleryNailSalon];
    case "luxury-noir":
      return [DEFAULT_IMAGES.aboutHairdresserCutting1, DEFAULT_IMAGES.heroBarbershop1, DEFAULT_IMAGES.gallerySalonSinks];
    case "dramatic-editorial":
      return [DEFAULT_IMAGES.aboutCuttingHaircuts2, DEFAULT_IMAGES.heroSalonInterior1, DEFAULT_IMAGES.gallerySpa1];
    case "editorial-bold":
      return [DEFAULT_IMAGES.aboutHairdresserCutting1, DEFAULT_IMAGES.heroSalonInterior1, DEFAULT_IMAGES.gallerySpa2];
    case "spa-wellness":
      return [DEFAULT_IMAGES.gallerySpa2, DEFAULT_IMAGES.gallerySpa1, DEFAULT_IMAGES.galleryNailSalon];
  }
}
