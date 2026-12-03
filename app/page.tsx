"use client";

import type { TemplateKey } from "@/lib/content/schema";
import { getPlatformSubdomainUrl } from "@/lib/tenant/subdomain";
import { KartelaStripe } from "@/components/brand/kartela";
import { Hero } from "@/components/landing/hero";
import { ServiceMarquee } from "@/components/landing/marquee";
import { DayStory } from "@/components/landing/day-story";
import { TemplateRail } from "@/components/landing/template-rail";
import { Closing } from "@/components/landing/closing";

// Demo salonların slug'ları. Slug hem localde ({slug}.localhost:3000) hem
// canlıda ({slug}.igncreative.com) salona çözülür; salon_domains'teki eski
// "test1" gibi önekler sadece yerel kayıtlarda geçerliydi.
const DEMO_DOMAINS: Record<TemplateKey, string> = {
  "luxury-noir": "test-salon-1",
  "vibrant-gradient": "test-salon-2",
  "dramatic-editorial": "test-salon-3",
  "editorial-bold": "test-salon-4",
  "spa-wellness": "ornek-salon",
};

export default function PlatformHome() {
  const demoUrls = Object.fromEntries(
    Object.entries(DEMO_DOMAINS).map(([key, prefix]) => [key, getPlatformSubdomainUrl(prefix)]),
  );

  return (
    <div className="min-h-screen bg-background font-body text-foreground">
      <KartelaStripe />
      <Hero demoUrl={demoUrls["luxury-noir"]} />
      <ServiceMarquee />
      <DayStory />
      <TemplateRail demoUrls={demoUrls} />
      <Closing />
    </div>
  );
}
