import { describe, expect, it } from "vitest";
import {
  SiteContentSchema,
  ThemeSchema,
  FALLBACK_CONTENT,
  FALLBACK_THEME,
} from "./schema";

const validContent = {
  version: 1,
  hero: {
    headline: "Şehrin en iyi kuaförü",
    subheadline: "Uzman ekip, modern teknikler",
    cta_label: "Randevu Al",
    image_url: "https://example.com/hero.jpg",
  },
  about: {
    title: "Hakkımızda",
    body: "15 yıllık tecrübe.",
  },
  gallery: {
    title: "Galeri",
    image_urls: ["https://example.com/1.jpg", "https://example.com/2.jpg"],
  },
  contact: {
    address: "Örnek Mah. No:1",
    phone: "+90 555 000 00 00",
    working_hours: [{ day: "Pazartesi", hours: "09:00-18:00" }],
  },
};

describe("SiteContentSchema", () => {
  it("geçerli içeriği kabul eder", () => {
    const result = SiteContentSchema.safeParse(validContent);
    expect(result.success).toBe(true);
  });

  it("opsiyonel alanlar olmadan da geçerlidir", () => {
    const result = SiteContentSchema.safeParse(validContent);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.hero.cta_label).toBe("Randevu Al");
    }
  });

  it("cta_label ve gallery.title verilmezse varsayılana düşer", () => {
    const { hero, gallery, ...rest } = validContent;
    const { cta_label, ...heroRest } = hero;
    const { title, ...galleryRest } = gallery;
    const result = SiteContentSchema.parse({
      ...rest,
      hero: heroRest,
      gallery: galleryRest,
    });
    expect(result.hero.cta_label).toBe("Hizmetlerimiz");
    expect(result.gallery.title).toBe("Galeri");
  });

  it("hero.headline eksikse reddeder", () => {
    const { headline, ...heroRest } = validContent.hero;
    const result = SiteContentSchema.safeParse({
      ...validContent,
      hero: heroRest,
    });
    expect(result.success).toBe(false);
  });

  it("geçersiz görsel URL'sini reddeder", () => {
    const result = SiteContentSchema.safeParse({
      ...validContent,
      hero: { ...validContent.hero, image_url: "not-a-url" },
    });
    expect(result.success).toBe(false);
  });

  it("version 1 dışındaki değerleri reddeder", () => {
    const result = SiteContentSchema.safeParse({ ...validContent, version: 2 });
    expect(result.success).toBe(false);
  });

  it("galeride 20'den fazla görseli reddeder", () => {
    const result = SiteContentSchema.safeParse({
      ...validContent,
      gallery: {
        ...validContent.gallery,
        image_urls: Array.from({ length: 21 }, (_, i) => `https://example.com/${i}.jpg`),
      },
    });
    expect(result.success).toBe(false);
  });

  it("FALLBACK_CONTENT her zaman şemayı geçer", () => {
    // get-site-data.ts, site_content bozuk/boşsa bu sabite düşüyor —
    // şema değişirse bu test kırılıp uyarır.
    expect(SiteContentSchema.safeParse(FALLBACK_CONTENT).success).toBe(true);
  });

  it("eski şekilli (yeni bölümler olmadan) kayıtlı içeriği hâlâ kabul eder", () => {
    const result = SiteContentSchema.safeParse(validContent);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.testimonials).toEqual({ title: "Müşteri Yorumları", items: [] });
      expect(result.data.team).toEqual({ title: "Ekibimiz", items: [] });
      expect(result.data.stats).toEqual({ items: [] });
      expect(result.data.before_after).toEqual({ title: "Öncesi / Sonrası", items: [] });
    }
  });

  it("YouTube ve Instagram video linklerini kabul eder", () => {
    const result = SiteContentSchema.safeParse({
      ...validContent,
      hero: {
        ...validContent.hero,
        video_urls: [
          "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          "https://www.instagram.com/reel/Cabc123XYZ/",
        ],
      },
      about: { ...validContent.about, video_url: "https://youtu.be/dQw4w9WgXcQ" },
    });
    expect(result.success).toBe(true);
  });

  it("desteklenmeyen (örn. Vimeo/TikTok) video linkini reddeder", () => {
    const result = SiteContentSchema.safeParse({
      ...validContent,
      hero: { ...validContent.hero, video_urls: ["https://vimeo.com/12345"] },
    });
    expect(result.success).toBe(false);
  });

  it("hero'da 4'ten fazla video linkini reddeder", () => {
    const result = SiteContentSchema.safeParse({
      ...validContent,
      hero: {
        ...validContent.hero,
        video_urls: Array.from({ length: 5 }, () => "https://youtu.be/dQw4w9WgXcQ"),
      },
    });
    expect(result.success).toBe(false);
  });

  it("testimonials/team/stats/before_after doğru şekilde parse eder", () => {
    const result = SiteContentSchema.safeParse({
      ...validContent,
      testimonials: { title: "Yorumlar", items: [{ name: "Ayşe K.", quote: "Harikaydı!", rating: 5 }] },
      team: { title: "Ekip", items: [{ name: "Mehmet", role: "Usta Berber" }] },
      stats: { items: [{ value: "12+", label: "Yıl Deneyim" }] },
      before_after: {
        title: "Önce/Sonra",
        items: [{ before_url: "https://example.com/before.jpg", after_url: "https://example.com/after.jpg" }],
      },
    });
    expect(result.success).toBe(true);
  });
});

describe("ThemeSchema", () => {
  it("geçerli hex renkleri kabul eder", () => {
    const result = ThemeSchema.safeParse({
      primary_color: "#18181b",
      secondary_color: "#f4f4f5",
    });
    expect(result.success).toBe(true);
  });

  it("font verilmezse inter'a düşer", () => {
    const result = ThemeSchema.parse({
      primary_color: "#18181b",
      secondary_color: "#f4f4f5",
    });
    expect(result.font).toBe("inter");
  });

  it("geçersiz hex kodu reddeder", () => {
    const result = ThemeSchema.safeParse({
      primary_color: "blue",
      secondary_color: "#f4f4f5",
    });
    expect(result.success).toBe(false);
  });

  it("tanımsız font değerini reddeder", () => {
    const result = ThemeSchema.safeParse({
      primary_color: "#18181b",
      secondary_color: "#f4f4f5",
      font: "comic-sans",
    });
    expect(result.success).toBe(false);
  });

  it("FALLBACK_THEME her zaman şemayı geçer", () => {
    expect(ThemeSchema.safeParse(FALLBACK_THEME).success).toBe(true);
  });
});
