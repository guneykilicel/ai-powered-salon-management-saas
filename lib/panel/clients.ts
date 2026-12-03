import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

// Telefon verildiyse aynı salonda aynı telefonlu müşteri tekrar kullanılır
// (telefon zaten normalize edilmiş olmalı), yoksa yeni müşteri oluşturulur.
export async function findOrCreateClient(
  supabase: SupabaseClient<Database>,
  salonId: string,
  fullName: string,
  phone: string | null,
): Promise<string> {
  if (phone) {
    const { data: found } = await supabase
      .from("clients")
      .select("id")
      .eq("salon_id", salonId)
      .eq("phone", phone)
      .maybeSingle();
    if (found) return found.id;
  }

  const { data, error } = await supabase
    .from("clients")
    .insert({ salon_id: salonId, full_name: fullName.trim(), phone })
    .select("id")
    .single();

  if (error) {
    // Aynı telefon eşzamanlı eklendiyse (uq_clients_salon_phone) mevcut kaydı kullan.
    if (error.code === "23505" && phone) {
      const { data: again } = await supabase
        .from("clients")
        .select("id")
        .eq("salon_id", salonId)
        .eq("phone", phone)
        .single();
      if (again) return again.id;
    }
    throw new Error(error.message);
  }
  return data.id;
}
