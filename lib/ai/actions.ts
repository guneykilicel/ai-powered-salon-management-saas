"use server";

import { revalidatePath } from "next/cache";
import { requireAiAccess } from "./access";
import { decidePendingAction, type DecideResult } from "./pending";
import { BY_NAME } from "./tools";

// Sohbetteki onay kartlarının Onayla / Reddet düğmeleri. Yetki: salon sahibi,
// kilit açık, Meta bağlantısı onaylı (requireAiAccess).
async function decide(slug: string, actionId: string, decision: "approve" | "reject"): Promise<DecideResult> {
  const access = await requireAiAccess(slug);
  if (!access.ok) return { ok: false, status: "gone", message: "Bu işlem için yetkiniz yok." };
  const result = await decidePendingAction(access.ctx, actionId, decision, access.userId, (name) => BY_NAME.get(name));
  revalidatePath(`/${slug}/panel/reklam`);
  return result;
}

export async function approveAction(slug: string, actionId: string) {
  return decide(slug, actionId, "approve");
}

export async function rejectAction(slug: string, actionId: string) {
  return decide(slug, actionId, "reject");
}
