"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { getPanelAccess } from "@/lib/panel/tablet-mode";
import { parseMoney } from "@/lib/money";
import { EXPENSE_CATEGORIES, type ExpenseCategory } from "@/lib/reports/expenses";

async function requireOwner(slug: string) {
  const salon = await getPanelSalon(slug);
  const access = await getPanelAccess(salon.id);
  if (!access.ownerUnlocked) throw new Error("Yönetici kilidi kapalı");
  return { salon, supabase: await createClient() };
}

function refresh(slug: string) {
  revalidatePath(`/${slug}/panel/yonetim`, "layout");
}

export async function addExpense(slug: string, month: string, formData: FormData) {
  const { salon, supabase } = await requireOwner(slug);
  const category = String(formData.get("category")) as ExpenseCategory;
  if (!EXPENSE_CATEGORIES.some((c) => c.key === category)) throw new Error("Geçersiz kategori");
  const label = String(formData.get("label") ?? "").trim() || EXPENSE_CATEGORIES.find((c) => c.key === category)!.label;

  const { error } = await supabase.from("expenses").insert({
    salon_id: salon.id,
    month: `${month}-01`,
    category,
    label,
    amount: parseMoney(formData.get("amount")) ?? 0,
    is_recurring: formData.get("is_recurring") === "on",
  });
  if (error) throw new Error(error.message);
  refresh(slug);
}

export async function updateExpense(slug: string, expenseId: string, formData: FormData) {
  const { salon, supabase } = await requireOwner(slug);
  const { error } = await supabase
    .from("expenses")
    .update({
      label: String(formData.get("label") ?? "").trim(),
      amount: parseMoney(formData.get("amount")) ?? 0,
      is_recurring: formData.get("is_recurring") === "on",
    })
    .eq("id", expenseId)
    .eq("salon_id", salon.id);
  if (error) throw new Error(error.message);
  refresh(slug);
}

export async function deleteExpense(slug: string, expenseId: string) {
  const { salon, supabase } = await requireOwner(slug);
  const { error } = await supabase.from("expenses").delete().eq("id", expenseId).eq("salon_id", salon.id);
  if (error) throw new Error(error.message);
  refresh(slug);
}

// Ay başlatıldıktan sonra eklenen çalışanların maaşını bu aya ekler (zaten
// maaş satırı olan çalışana dokunmaz).
export async function addMissingSalaries(slug: string, month: string) {
  const { salon, supabase } = await requireOwner(slug);
  const [{ data: employees }, { data: existing }] = await Promise.all([
    supabase.from("employees").select("id, full_name, monthly_salary").eq("salon_id", salon.id).eq("is_active", true),
    supabase.from("expenses").select("employee_id").eq("salon_id", salon.id).eq("month", `${month}-01`).eq("category", "maas"),
  ]);
  const has = new Set((existing ?? []).map((e) => e.employee_id));
  const missing = (employees ?? []).filter((e) => !has.has(e.id));
  if (missing.length) {
    const { error } = await supabase.from("expenses").insert(
      missing.map((e) => ({
        salon_id: salon.id,
        month: `${month}-01`,
        category: "maas",
        label: e.full_name,
        amount: e.monthly_salary,
        employee_id: e.id,
        is_recurring: true,
      })),
    );
    if (error) throw new Error(error.message);
  }
  refresh(slug);
}
