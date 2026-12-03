import { createClient } from "@/lib/supabase/server";
import { getPanelAccess } from "@/lib/panel/tablet-mode";
import { getSalonMetaAccount, type SalonMetaAccount } from "@/lib/meta/accounts";
import { buildToolContext } from "./context";
import type { ToolContext } from "./tools/types";

export type AiAccess =
  | { ok: true; userId: string; salon: { id: string; name: string; slug: string; timezone: string }; account: SalonMetaAccount; ctx: ToolContext }
  | { ok: false; status: 401 | 403 | 404 | 409; error: "unauthenticated" | "locked" | "not_found" | "not_connected" };

// AI sohbeti ve onay işlemleri için ortak kapı: oturum açık, salon bu
// kullanıcının (RLS), cihaz tablet modunda kilitli değil ve salonun Meta
// bağlantısı platform admin tarafından onaylanmış olmalı.
export async function requireAiAccess(slug: string): Promise<AiAccess> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, status: 401, error: "unauthenticated" };

  const { data: salon } = await supabase
    .from("salons")
    .select("id, name, slug, timezone")
    .eq("slug", slug)
    .maybeSingle();
  if (!salon) return { ok: false, status: 404, error: "not_found" };

  const access = await getPanelAccess(salon.id);
  if (!access.ownerUnlocked) return { ok: false, status: 403, error: "locked" };

  const account = await getSalonMetaAccount(salon.id);
  if (!account || account.status !== "connected") return { ok: false, status: 409, error: "not_connected" };

  return { ok: true, userId: user.id, salon, account, ctx: buildToolContext(salon, account) };
}
