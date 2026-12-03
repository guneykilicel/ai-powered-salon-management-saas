import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { monthRange, type ReportVisit } from "@/lib/reports/revenue";

export type MonthVisit = ReportVisit & {
  payments: { method: string; amount: number }[];
  items: (ReportVisit["items"][number] & { employee_id: string | null })[];
};

// Ayın kasada kapanmış (paid) adisyonları; kalemler, çalışanlar ve ödemelerle.
export async function loadPaidVisits(
  supabase: SupabaseClient<Database>,
  salonId: string,
  month: string,
  timeZone: string,
): Promise<MonthVisit[]> {
  const [start, end] = monthRange(month, timeZone);
  const { data } = await supabase
    .from("visits")
    .select(
      "id, paid_at, paid_total, clients(full_name), payments(method, amount), visit_items(service_name, system_price, staff_price, employee_id, employees(full_name))",
    )
    .eq("salon_id", salonId)
    .eq("status", "paid")
    .gte("paid_at", start)
    .lt("paid_at", end)
    .order("paid_at");

  return (data ?? []).map((v) => ({
    id: v.id,
    paid_at: v.paid_at as string,
    paid_total: Number(v.paid_total),
    client_name: v.clients?.full_name ?? "—",
    payments: v.payments.map((p) => ({ method: p.method, amount: Number(p.amount) })),
    items: v.visit_items.map((i) => ({
      service_name: i.service_name,
      system_price: i.system_price === null ? null : Number(i.system_price),
      staff_price: Number(i.staff_price),
      employee_id: i.employee_id,
      employee_name: i.employees?.full_name ?? null,
    })),
  }));
}
