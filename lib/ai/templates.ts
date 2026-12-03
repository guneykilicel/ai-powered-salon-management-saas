// Kadın kuaförlerine özel kampanya şablonları. AI metni salona göre yazar;
// şablon kampanyanın adını ve AI'ya verilen yönergeyi belirler.
export const CAMPAIGN_TEMPLATES = {
  balayaj: { label: "Balayaj / Ombre", hint: "doğal geçişler, yıpratmadan açma, kişiye özel renk" },
  keratin: { label: "Keratin bakımı", hint: "elektriklenmeyen, parlak, düz saç; kalıcılık süresi" },
  sac_boyasi: { label: "Saç boyası", hint: "tek renk, dip boya, beyaz kapatma, doğal tonlar" },
  gelin_saci: { label: "Gelin saçı", hint: "gelin ve nişan saçı, prova, özel gün hazırlığı" },
  sac_bakimi: { label: "Saç bakımı", hint: "yıpranmış saç bakımı, botoks/kolajen bakım, uç kırıkları" },
  ozel_gun: { label: "Özel gün kampanyası", hint: "8 Mart, Anneler Günü, bayram, yılbaşı gibi dönem kampanyası" },
} as const;

export type TemplateKey = keyof typeof CAMPAIGN_TEMPLATES;
export const TEMPLATE_KEYS = Object.keys(CAMPAIGN_TEMPLATES) as [TemplateKey, ...TemplateKey[]];

export const DESTINATIONS = {
  instagram_direct: { label: "Instagram DM", metaDestination: "INSTAGRAM_DIRECT" },
  whatsapp: { label: "WhatsApp", metaDestination: "WHATSAPP" },
} as const;

export type DestinationKey = keyof typeof DESTINATIONS;
