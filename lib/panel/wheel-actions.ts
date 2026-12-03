"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function markSpinRedeemed(spinId: string, slug: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_wheel_spin_redeemed", {
    p_spin_id: spinId,
  });
  if (error) throw new Error(error.message);
  revalidatePath(`/${slug}/panel/cark`);
}

export async function updateWheelPrize(
  prizeId: string,
  slug: string,
  formData: FormData,
) {
  const supabase = await createClient();

  const isDisplayOnly = formData.get("is_display_only") === "on";
  const rawAmount = String(formData.get("amount_tl") ?? "").trim();
  const isEmpty = formData.get("is_empty") === "on";

  const { error } = await supabase
    .from("wheel_prizes")
    .update({
      label: String(formData.get("label") ?? "").trim(),
      amount_tl: isEmpty || !rawAmount ? null : Number(rawAmount),
      is_empty: isEmpty,
      weight: isDisplayOnly ? 0 : Number(formData.get("weight") ?? 0),
      is_display_only: isDisplayOnly,
      is_active: formData.get("is_active") === "on",
    })
    .eq("id", prizeId);

  if (error) throw new Error(error.message);

  revalidatePath(`/${slug}/panel/cark/ayarlar`);
  revalidatePath(`/${slug}`);
}
