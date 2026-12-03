import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

const publicClient = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
);

// react cache() ile aynı istek içinde layout+page çift sorgu atmaz.
export const getSalonBySlug = cache(async (slug: string) => {
  const { data } = await publicClient
    .from("salons")
    .select("id, slug, name, status, template_id")
    .eq("slug", slug)
    .maybeSingle();

  return data;
});
