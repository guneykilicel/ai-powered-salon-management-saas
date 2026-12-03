import { z } from "zod";
import { isSupportedVideoUrl } from "@/lib/content/video-embed";

// Sadece YouTube/Instagram linklerini kabul eden video URL şeması — VideoEmbed
// bileşeni bunların dışındaki host'ları render edemiyor, bu yüzden hatayı
// kaynağında (form doğrulama) veriyoruz.
export const videoUrlSchema = z
  .string()
  .url()
  .refine(isSupportedVideoUrl, {
    message: "Sadece YouTube veya Instagram video linki kabul edilir.",
  });

export const SiteContentSchema = z.object({
  version: z.literal(1),
  hero: z.object({
    headline: z.string(),
    subheadline: z.string().optional(),
    cta_label: z.string().default("Hizmetlerimiz"),
    image_url: z.string().url().optional(),
    video_urls: z.array(videoUrlSchema).max(4).optional(),
  }),
  about: z.object({
    title: z.string(),
    body: z.string(),
    image_url: z.string().url().optional(),
    video_url: videoUrlSchema.optional(),
  }),
  gallery: z.object({
    title: z.string().default("Galeri"),
    image_urls: z.array(z.string().url()).max(20),
    video_urls: z.array(videoUrlSchema).max(10).optional(),
  }),
  contact: z.object({
    address: z.string(),
    phone: z.string(),
    whatsapp: z.string().optional(),
    instagram: z.string().optional(),
    map_embed_url: z.string().url().optional(),
    working_hours: z.array(z.object({ day: z.string(), hours: z.string() })),
  }),
  testimonials: z
    .object({
      title: z.string().default("Müşteri Yorumları"),
      items: z
        .array(
          z.object({
            name: z.string(),
            quote: z.string(),
            rating: z.number().min(1).max(5).optional(),
          }),
        )
        .max(9)
        .default([]),
    })
    .default({ title: "Müşteri Yorumları", items: [] }),
  team: z
    .object({
      title: z.string().default("Ekibimiz"),
      items: z
        .array(
          z.object({
            name: z.string(),
            role: z.string().optional(),
            image_url: z.string().url().optional(),
          }),
        )
        .max(8)
        .default([]),
    })
    .default({ title: "Ekibimiz", items: [] }),
  stats: z
    .object({
      items: z
        .array(
          z.object({
            value: z.string(),
            label: z.string(),
          }),
        )
        .max(6)
        .default([]),
    })
    .default({ items: [] }),
  before_after: z
    .object({
      title: z.string().default("Öncesi / Sonrası"),
      items: z
        .array(
          z.object({
            before_url: z.string().url(),
            after_url: z.string().url(),
            caption: z.string().optional(),
          }),
        )
        .max(8)
        .default([]),
    })
    .default({ title: "Öncesi / Sonrası", items: [] }),
});

export type SiteContent = z.infer<typeof SiteContentSchema>;

export const ThemeSchema = z.object({
  primary_color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  secondary_color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  font: z.enum(["inter", "poppins", "playfair"]).default("inter"),
});

export type Theme = z.infer<typeof ThemeSchema>;

// site_content boş/bozuksa (örn. henüz hiç düzenlenmemiş yeni salon) public
// sayfanın çökmemesi için kullanılan güvenli varsayılanlar.
export const FALLBACK_CONTENT = SiteContentSchema.parse({
  version: 1,
  hero: { headline: "Hoş geldiniz" },
  about: { title: "Hakkımızda", body: "" },
  gallery: { image_urls: [] },
  contact: { address: "", phone: "", working_hours: [] },
});

export const FALLBACK_THEME = ThemeSchema.parse({
  primary_color: "#18181b",
  secondary_color: "#f4f4f5",
});

// 5 seçilebilir şablon (§ Plan: Şablon Sistemi)
export const TEMPLATE_KEYS = [
  "vibrant-gradient", // 1. Sikha — enerjik & renkli
  "luxury-noir", // 2. Gielly Green — lüks & prestijli
  "dramatic-editorial", // 3. Bedouin's Daughter — lüks & dramatik
  "editorial-bold", // 4. Strand Haven — modern & minimal
  "spa-wellness", // 5. Lunaria — spa & wellness
] as const;

export type TemplateKey = (typeof TEMPLATE_KEYS)[number];
