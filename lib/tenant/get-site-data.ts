import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public-client";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  SiteContentSchema,
  ThemeSchema,
  FALLBACK_CONTENT,
  FALLBACK_THEME,
} from "@/lib/content/schema";
import type { TemplateKey } from "@/lib/content/schema";

const publicClient = createPublicClient();

export const getTenantSiteData = cache(async (slug: string) => {
  const { data: salon } = await publicClient
    .from("salons")
    .select("id, slug, name, status, template_id")
    .eq("slug", slug)
    .maybeSingle();

  if (!salon) return null;

  const [{ data: siteContent }, { data: services }, { data: wheelPrizes }, { data: booking }] = await Promise.all([
    publicClient
      .from("site_content")
      .select("content, theme, logo_url")
      .eq("salon_id", salon.id)
      .maybeSingle(),
    publicClient
      .from("services")
      .select("id, name, description, price_text, image_url, sort_order")
      .eq("salon_id", salon.id)
      .eq("is_active", true)
      .order("sort_order"),
    publicClient
      .from("wheel_prizes")
      .select("id, label, amount_tl, is_display_only, sort_order")
      .eq("salon_id", salon.id)
      .eq("is_active", true)
      .order("sort_order"),
    // booking_settings sadece salon admin'ine açık (RLS); herkese açık sitede
    // yalnızca bu tek bayrak sunucu tarafında okunuyor.
    createAdminClient()
      .from("booking_settings")
      .select("online_enabled")
      .eq("salon_id", salon.id)
      .maybeSingle(),
  ]);

  const contentParsed = SiteContentSchema.safeParse(siteContent?.content);
  const themeParsed = ThemeSchema.safeParse(siteContent?.theme);

  return {
    salon: { ...salon, template_id: salon.template_id as TemplateKey },
    content: contentParsed.success ? contentParsed.data : FALLBACK_CONTENT,
    theme: themeParsed.success ? themeParsed.data : FALLBACK_THEME,
    logoUrl: siteContent?.logo_url ?? null,
    services: services ?? [],
    wheelPrizes: wheelPrizes ?? [],
    bookingEnabled: salon.status === "active" && (booking?.online_enabled ?? false),
  };
});
