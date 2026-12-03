import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { SYSTEM_PROMPT, salonContextMessage } from "./system-prompt";
import { createPendingAction, proposalToolResult } from "./pending";
import { ANTHROPIC_TOOLS, BY_NAME, executeTool } from "./tools";
import type { ToolContext } from "./tools/types";

type MessageParam = Anthropic.Beta.Messages.BetaMessageParam;
type ToolResult = Anthropic.Beta.Messages.BetaToolResultBlockParam;

// Model env'den değiştirilebilir; varsayılan plan kararı (maliyet/performans).
export const AI_MODEL = process.env.AI_MODEL || "claude-sonnet-5-5";
// Bir kullanıcı mesajı için en fazla kaç model turu (araç döngüsü sınırı)
const MAX_ITERATIONS = 8;

export type ChatEvent =
  | { type: "text"; text: string }
  | { type: "tool"; name: string }
  | { type: "proposal"; id: string; summary: string; amountTry: number | null }
  | { type: "notice"; message: string }
  | { type: "done" };

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic());

export async function loadHistory(conversationId: string): Promise<MessageParam[]> {
  const { data, error } = await createAdminClient()
    .from("ai_messages")
    .select("role, content")
    .eq("conversation_id", conversationId)
    .order("id");
  if (error) throw new Error(error.message);
  return (data ?? []).map((m) => ({ role: m.role, content: m.content }) as MessageParam);
}

async function append(conversationId: string, salonId: string, message: MessageParam) {
  const { error } = await createAdminClient()
    .from("ai_messages")
    .insert({ conversation_id: conversationId, salon_id: salonId, role: message.role, content: message.content as NonNullable<Json> });
  if (error) throw new Error(error.message);
}

async function recordUsage(salonId: string, usage: Anthropic.Beta.Messages.BetaUsage) {
  await createAdminClient().rpc("add_ai_usage", {
    p_salon_id: salonId,
    p_input: usage.input_tokens,
    p_output: usage.output_tokens,
    p_cache_read: usage.cache_read_input_tokens ?? 0,
    p_cache_write: usage.cache_creation_input_tokens ?? 0,
  });
}

function lastSystemText(history: MessageParam[]): string | null {
  for (let i = history.length - 1; i >= 0; i--) {
    const m = history[i];
    if (m.role === "system") return typeof m.content === "string" ? m.content : null;
  }
  return null;
}

// Kuaförün tek bir mesajını işler: geçmişe ekler, modeli araçlarla döngüde
// çalıştırır, her turu saklar ve olayları (metin parçaları, araç kullanımı,
// onay kartları) emit ile dışarı akıtır. Geçmiş YALNIZ SONA EKLENİR — thinking
// blokları dahil hiçbir mesaj değiştirilmez ya da silinmez (önbellek ve
// korunan düşünme blokları buna dayanır).
export async function runTurn({
  ctx,
  conversationId,
  userText,
  emit,
  readOnly = false,
}: {
  ctx: ToolContext;
  conversationId: string;
  userText: string;
  emit: (e: ChatEvent) => void;
  // Otomatik akışlar (haftalık rapor): yazma araçları öneri bile oluşturamaz
  readOnly?: boolean;
}): Promise<void> {
  const messages = await loadHistory(conversationId);

  const userMessage: MessageParam = { role: "user", content: [{ type: "text", text: userText }] };
  messages.push(userMessage);
  await append(conversationId, ctx.salonId, userMessage);

  // Değişen bağlam (tarih, salon ayarları) sistem istemine değil, kullanıcı
  // mesajının hemen ardına konuşma içi sistem mesajı olarak eklenir.
  const contextText = salonContextMessage(ctx);
  if (lastSystemText(messages) !== contextText) {
    const systemMessage: MessageParam = { role: "system", content: contextText };
    messages.push(systemMessage);
    await append(conversationId, ctx.salonId, systemMessage);
  }

  let parseRetries = 0;
  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const stream = anthropic().beta.messages.stream({
      model: AI_MODEL,
      max_tokens: 16000,
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      tools: ANTHROPIC_TOOLS,
      messages,
      // Konuşma büyüdükçe son bloğa taşınan otomatik önbellek noktası
      cache_control: { type: "ephemeral" },
      thinking: { type: "adaptive" },
      output_config: { effort: "medium" },
      // Model bir isteği güvenlik gerekçesiyle reddederse sunucu, reddin
      // türüne göre uygun yedek modelle aynı isteği tekrar dener.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
    stream.on("text", (text) => emit({ type: "text", text }));

    let message: Anthropic.Beta.Messages.BetaMessage;
    try {
      message = await stream.finalMessage();
      parseRetries = 0;
    } catch (err) {
      // Eager input streaming: çözümlenemeyen araç girdisi ya da kopan bağlantı
      // turu yeniden dener; API hataları yukarı fırlatılır.
      if (err instanceof Anthropic.APIError || parseRetries++ >= 2) throw err;
      continue;
    }

    await recordUsage(ctx.salonId, message.usage);
    const assistantMessage: MessageParam = { role: "assistant", content: message.content };
    messages.push(assistantMessage);
    await append(conversationId, ctx.salonId, assistantMessage);

    if (message.stop_reason === "refusal") {
      emit({ type: "notice", message: "Bu isteğe yardımcı olamıyorum. Lütfen soruyu farklı şekilde sorun." });
      break;
    }
    if (message.stop_reason === "pause_turn") continue;
    if (message.stop_reason === "max_tokens") {
      emit({ type: "notice", message: "Cevap çok uzadı ve yarıda kesildi. Soruyu daraltarak tekrar sorun." });
      break;
    }

    const toolUses = message.content.filter(
      (b): b is Anthropic.Beta.Messages.BetaToolUseBlock => b.type === "tool_use",
    );
    if (message.stop_reason !== "tool_use" || toolUses.length === 0) break;

    // Paralel çağrıların hepsinin sonucu tek kullanıcı mesajında döner.
    const results: ToolResult[] = await Promise.all(
      toolUses.map(async (tu): Promise<ToolResult> => {
        emit({ type: "tool", name: tu.name });
        if (readOnly && BY_NAME.get(tu.name)?.kind === "write") {
          return { type: "tool_result", tool_use_id: tu.id, content: "Otomatik raporda işlem önerilemez; öneriyi yalnız metin olarak yaz.", is_error: true };
        }
        const outcome = await executeTool(tu.name, tu.input, ctx);
        if (outcome.kind === "result") {
          return { type: "tool_result", tool_use_id: tu.id, content: outcome.content, is_error: outcome.isError };
        }
        // Yazma aracı: çalıştırılmaz, kuaförün onayına düşer.
        const id = await createPendingAction(ctx, conversationId, tu.name, outcome.input, outcome.summary, outcome.amountTry);
        emit({ type: "proposal", id, summary: outcome.summary, amountTry: outcome.amountTry });
        return { type: "tool_result", tool_use_id: tu.id, content: proposalToolResult(id) };
      }),
    );
    const toolResultMessage: MessageParam = { role: "user", content: results };
    messages.push(toolResultMessage);
    await append(conversationId, ctx.salonId, toolResultMessage);

    if (i === MAX_ITERATIONS - 1) {
      emit({ type: "notice", message: "Bu soru için çok fazla adım gerekti; lütfen daha kısa bir soru sorun." });
    }
  }

  await createAdminClient()
    .from("ai_conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId);
  emit({ type: "done" });
}
