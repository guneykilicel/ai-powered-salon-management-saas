import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAiAccess } from "@/lib/ai/access";
import { runTurn, type ChatEvent } from "@/lib/ai/chat";
import { monthlyTokenLimit, usageMonth } from "@/lib/ai/context";
import { quotaTokens } from "@/lib/ai/pricing";

const Body = z.object({
  slug: z.string().min(1),
  conversationId: z.string().uuid().nullable().optional(),
  message: z.string().trim().min(1).max(2000),
});

// Kuaförün AI reklam asistanına mesajı. Yanıt NDJSON akışıdır: her satır bir
// ChatEvent (metin parçası, araç kullanımı, onay kartı, uyarı) — tarayıcı
// metni geldikçe gösterir. İlk satır konuşma ID'sini taşır.
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const { slug, message } = parsed.data;

  const access = await requireAiAccess(slug);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const { salon, ctx, userId } = access;
  const admin = createAdminClient();

  // Pilotta AI maliyeti platformda: salon başına aylık token tavanı.
  const { data: usage } = await admin
    .from("ai_usage")
    .select("input_tokens, output_tokens, cache_read_tokens, cache_write_tokens")
    .eq("salon_id", salon.id)
    .eq("month", usageMonth())
    .maybeSingle();
  const used = usage ? quotaTokens(usage) : 0;
  if (used >= monthlyTokenLimit()) return NextResponse.json({ error: "quota" }, { status: 429 });

  let conversationId = parsed.data.conversationId ?? null;
  if (conversationId) {
    const { data: conv } = await admin
      .from("ai_conversations")
      .select("id")
      .eq("id", conversationId)
      .eq("salon_id", salon.id)
      .maybeSingle();
    if (!conv) return NextResponse.json({ error: "not_found" }, { status: 404 });
  } else {
    const { data: conv, error } = await admin
      .from("ai_conversations")
      .insert({ salon_id: salon.id, user_id: userId, title: message.slice(0, 60) })
      .select("id")
      .single();
    if (error) return NextResponse.json({ error: "server" }, { status: 500 });
    conversationId = conv.id;
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (e: ChatEvent | { type: "conversation"; id: string }) =>
        controller.enqueue(encoder.encode(`${JSON.stringify(e)}\n`));
      send({ type: "conversation", id: conversationId });
      try {
        await runTurn({ ctx, conversationId, userText: message, emit: send });
      } catch (err) {
        const text =
          err instanceof Anthropic.RateLimitError || err instanceof Anthropic.InternalServerError
            ? "Asistan şu an çok yoğun, birkaç dakika sonra tekrar deneyin."
            : err instanceof Anthropic.APIError
              ? "Asistana ulaşılamadı, lütfen tekrar deneyin."
              : "Beklenmeyen bir hata oldu, lütfen tekrar deneyin.";
        console.error("ai-chat", err);
        send({ type: "notice", message: text });
        send({ type: "done" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
