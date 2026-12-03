import type { SiteContent, Theme } from "@/lib/content/schema";

export type TemplateService = {
  id: string;
  name: string;
  description: string | null;
  price_text: string | null;
  image_url: string | null;
};

export type TemplateWheelPrize = {
  id: string;
  label: string;
  amount_tl: number | null;
  is_display_only: boolean;
  sort_order: number;
};

export type TemplateProps = {
  salonId: string;
  salonName: string;
  logoUrl: string | null;
  content: SiteContent;
  theme: Theme;
  services: TemplateService[];
  wheelPrizes: TemplateWheelPrize[];
  // Salon online randevuyu açtıysa şablon başlığında /randevu linki gösterilir.
  bookingEnabled: boolean;
};
