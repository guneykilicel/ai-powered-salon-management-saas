import { cache } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Panel sayfaları ve layout'ları aynı istekte salonu tekrar tekrar sorgulamasın
// diye React cache ile tekilleştirilmiş. Yetki kontrolü (protected) layout'ta
// yapılıyor; RLS zaten sadece admin'in kendi salonunu döndürüyor.
export const getPanelSalon = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data: salon } = await supabase
    .from("salons")
    .select("id, name, slug, timezone")
    .eq("slug", slug)
    .maybeSingle();
  if (!salon) notFound();
  return salon;
});
