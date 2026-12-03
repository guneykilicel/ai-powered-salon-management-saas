import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import type { AiTool, ToolContext } from "./tools/types";

// Onaya düşen işlemler 24 saat sonra geçersiz olur: bütçe ve hesap durumu
// değişmiş olabilir, kuaför eski bir kartı yanlışlıkla onaylamasın.
export const PENDING_TTL_MS = 24 * 60 * 60 * 1000;

// Onay/ret sonrası konuşmaya eklenen not. Kullanıcı rolüyle saklanır (asistan
// turundan sonra sistem mesajı gelemez); ekranda olay satırı olarak gösterilir.
export const ACTION_NOTE_PREFIX = "[İşlem notu]";

// Haftalık raporu başlatan otomatik istek (ekranda olay satırı olarak görünür)
export const REPORT_REQUEST_PREFIX = "[Haftalık rapor isteği]";

export async function createPendingAction(
  ctx: ToolContext,
  conversationId: string | null,
  toolName: string,
  input: unknown,
  summary: string,
  amountTry: number | null,
): Promise<string> {
  const { data, error } = await createAdminClient()
    .from("ai_pending_actions")
    .insert({
      salon_id: ctx.salonId,
      conversation_id: conversationId,
      tool_name: toolName,
      input: input as NonNullable<Json>,
      summary,
      amount_try: amountTry,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id;
}

export function proposalToolResult(id: string): string {
  return JSON.stringify({
    status: "onay_bekliyor",
    action_id: id,
    note: "Onay kartı salon sahibine gösterildi. Salon sahibi onaylayana kadar hiçbir şey değişmedi; işlemi yaptığını söyleme.",
  });
}

export type DecideResult =
  | { ok: true; status: "executed" | "rejected"; summary: string }
  | { ok: false; status: "failed" | "expired" | "gone"; summary?: string; message: string };

// Kuaförün onay/ret kararını uygular. Kart, status='pending' koşullu tek bir
// UPDATE ile sahiplenilir — iki kez basılsa ya da iki sekmede onaylansa bile
// işlem bir kez çalışır. Onayda araç girdisi yeniden doğrulanır (hesap kilidi,
// bütçe tavanı), sonra Meta'da uygulanır; sonuç konuşmaya not olarak eklenir.
export async function decidePendingAction(
  ctx: ToolContext,
  actionId: string,
  decision: "approve" | "reject",
  userId: string,
  // Araç kaydı (testte sahte araçlar verilebilsin diye parametre)
  resolveTool: (name: string) => AiTool | undefined,
): Promise<DecideResult> {
  const admin = createAdminClient();
  const now = new Date();
  const { data: claimed } = await admin
    .from("ai_pending_actions")
    .update({ decided_at: now.toISOString(), decided_by: userId })
    .eq("id", actionId)
    .eq("salon_id", ctx.salonId)
    .eq("status", "pending")
    .is("decided_at", null)
    .select("id, tool_name, input, summary, conversation_id, created_at")
    .maybeSingle();
  if (!claimed) return { ok: false, status: "gone", message: "Bu işlem zaten sonuçlanmış." };

  const finish = async (status: "executed" | "rejected" | "failed" | "expired", result: unknown, note: string) => {
    await admin.from("ai_pending_actions").update({ status, result: result as NonNullable<Json> }).eq("id", actionId);
    if (claimed.conversation_id) {
      await admin.from("ai_messages").insert({
        conversation_id: claimed.conversation_id,
        salon_id: ctx.salonId,
        role: "user",
        content: [{ type: "text", text: `${ACTION_NOTE_PREFIX} ${note}` }],
      });
      await admin.from("ai_conversations").update({ updated_at: now.toISOString() }).eq("id", claimed.conversation_id);
    }
  };

  if (now.getTime() - new Date(claimed.created_at).getTime() > PENDING_TTL_MS) {
    await finish("expired", null, `Süresi dolduğu için uygulanmadı: ${claimed.summary}`);
    return { ok: false, status: "expired", summary: claimed.summary, message: "Bu önerinin süresi dolmuş, asistandan yeniden isteyin." };
  }
  if (decision === "reject") {
    await finish("rejected", null, `Salon sahibi reddetti, uygulanmadı: ${claimed.summary}`);
    return { ok: true, status: "rejected", summary: claimed.summary };
  }

  const tool = resolveTool(claimed.tool_name);
  const parsed = tool?.schema.safeParse(claimed.input);
  if (!tool || !tool.propose || !parsed?.success) {
    await finish("failed", { error: "invalid_tool" }, `Uygulanamadı (geçersiz işlem): ${claimed.summary}`);
    return { ok: false, status: "failed", summary: claimed.summary, message: "Bu işlem uygulanamadı." };
  }
  try {
    await tool.propose(parsed.data, ctx);
    const result = await tool.run(parsed.data, ctx);
    await finish("executed", result ?? null, `Salon sahibi onayladı ve uygulandı: ${claimed.summary} Sonuç: ${JSON.stringify(result)}`);
    return { ok: true, status: "executed", summary: claimed.summary };
  } catch (e) {
    const message =
      e instanceof Error ? ("userMessage" in e && typeof e.userMessage === "string" && e.userMessage) || e.message : "Bilinmeyen hata";
    await finish("failed", { error: message }, `Onaylandı ama uygulanamadı: ${claimed.summary} Hata: ${message}`);
    return { ok: false, status: "failed", summary: claimed.summary, message };
  }
}

