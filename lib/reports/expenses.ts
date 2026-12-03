import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export const EXPENSE_CATEGORIES = [
  { key: "maas", label: "Çalışan Maaşları" },
  { key: "kira", label: "Kira" },
  { key: "malzeme", label: "Malzeme" },
  { key: "muhasebe", label: "Muhasebe" },
  { key: "bagkur", label: "Bağ-Kur" },
  { key: "sgk", label: "SGK" },
  { key: "kdv", label: "KDV" },
  { key: "borc", label: "Borç" },
  { key: "bilinmeyen", label: "Bilinmeyen" },
  { key: "diger", label: "Diğer" },
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]["key"];

// Ayın giderlerini getirir. `initialize` (sadece içinde bulunulan ay için
// verilir) ise ay ilk kez açıldığında önceki ayın tekrarlayan giderleri ve
// çalışan maaşları kopyalanır (ensure_month_expenses, idempotent). Geçmiş
// aylar otomatik doldurulmaz — sistem kullanılmadan önceki aylara maaş
// yazılıp raporları şişirmesin.
export async function loadMonthExpenses(
  supabase: SupabaseClient<Database>,
  salonId: string,
  month: string,
  initialize: boolean,
) {
  if (initialize) {
    await supabase.rpc("ensure_month_expenses", { p_salon_id: salonId, p_month: `${month}-01` });
  }
  const { data } = await supabase
    .from("expenses")
    .select("id, category, label, amount, is_recurring, employee_id")
    .eq("salon_id", salonId)
    .eq("month", `${month}-01`)
    .order("created_at");
  const expenses = (data ?? []).map((e) => ({ ...e, amount: Number(e.amount) }));
  const total = Math.round(expenses.reduce((s, e) => s + e.amount, 0) * 100) / 100;
  return { expenses, total };
}
