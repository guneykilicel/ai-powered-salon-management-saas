import type { ComponentType } from "react";
import type { TemplateProps } from "./types";
import type { TemplateKey } from "@/lib/content/schema";
import VibrantGradientTemplate from "@/components/templates/vibrant-gradient";
import LuxuryNoirTemplate from "@/components/templates/luxury-noir";
import DramaticEditorialTemplate from "@/components/templates/dramatic-editorial";
import EditorialBoldTemplate from "@/components/templates/editorial-bold";
import SpaWellnessTemplate from "@/components/templates/spa-wellness";

export const TEMPLATE_COMPONENTS: Record<TemplateKey, ComponentType<TemplateProps>> = {
  "vibrant-gradient": VibrantGradientTemplate,
  "luxury-noir": LuxuryNoirTemplate,
  "dramatic-editorial": DramaticEditorialTemplate,
  "editorial-bold": EditorialBoldTemplate,
  "spa-wellness": SpaWellnessTemplate,
};
