import type { TemplateKey } from "@/lib/content/schema";

export type TemplateCatalogEntry = {
  key: TemplateKey;
  label: string;
  designRef: string;
  description: string;
  swatch: string;
};

type CatalogDetails = Omit<TemplateCatalogEntry, "key">;

// Record<TemplateKey, ...> olduğu için TEMPLATE_KEYS'teki bir anahtar burada
// eksik kalırsa derleme hatası verir — 5 şablonu senkron tutmanın garantisi.
const TEMPLATE_CATALOG_DETAILS: Record<TemplateKey, CatalogDetails> = {
  "vibrant-gradient": {
    label: "Enerjik & Renkli",
    designRef: "Sikha",
    description:
      "Canlı renkler ve yüzen ürün görselleriyle enerjik bir açılış sayfası isteyen salonlar için.",
    swatch: "linear-gradient(135deg, #ec4899, #8b5cf6)",
  },
  "luxury-noir": {
    label: "Lüks & Prestijli",
    designRef: "Gielly Green",
    description:
      "Koyu bordo ve krem tonlarıyla zarif, minimal bir prestij hissi.",
    swatch: "linear-gradient(135deg, #1c1410, #7c2d12)",
  },
  "dramatic-editorial": {
    label: "Lüks & Dramatik",
    designRef: "Bedouin's Daughter",
    description:
      "Koyu ve dramatik bir sahne — akordeon detaylar, retro vurgulu tipografi.",
    swatch: "linear-gradient(135deg, #1c1917, #292524)",
  },
  "editorial-bold": {
    label: "Modern & Minimal",
    designRef: "Strand Haven",
    description:
      "Siyah-beyaz, dev tipografi — portföy gibi sade ve keskin bir görünüm.",
    swatch: "linear-gradient(135deg, #000000, #71717a)",
  },
  "spa-wellness": {
    label: "Spa & Wellness",
    designRef: "Lunaria",
    description:
      "Temiz beyaz zemin, hizmetleri ürün kartı gibi sunan ferah bir spa hissi.",
    swatch: "linear-gradient(135deg, #86efac, #f5f5f4)",
  },
};

export const TEMPLATE_CATALOG: TemplateCatalogEntry[] = Object.entries(
  TEMPLATE_CATALOG_DETAILS,
).map(([key, details]) => ({ key: key as TemplateKey, ...details }));

export const TEMPLATE_CATALOG_BY_KEY: Record<TemplateKey, TemplateCatalogEntry> =
  Object.fromEntries(TEMPLATE_CATALOG.map((entry) => [entry.key, entry])) as Record<
    TemplateKey,
    TemplateCatalogEntry
  >;
