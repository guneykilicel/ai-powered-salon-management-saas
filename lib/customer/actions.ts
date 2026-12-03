"use server";

import { createClient } from "@/lib/supabase/server";

// Bir müşteri bir salon domaininde ilk kez giriş/kayıt yaptığında
// salon_customers'a otomatik eklenir. Aynı auth.users hesabı birden
// fazla salonda müşteri olabilir — her salonda ayrı bir satır oluşur,
// bu da çark hakkının salon başına ayrı hesaplanmasını sağlıyor.
export async function joinSalonAsCustomer(slug: string) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  const { data: salon } = await supabase
    .from("salons")
    .select("id")
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();

  if (!salon) return;

  await supabase
    .from("salon_customers")
    .upsert(
      { salon_id: salon.id, user_id: user.id },
      { onConflict: "salon_id,user_id", ignoreDuplicates: true },
    );
}
