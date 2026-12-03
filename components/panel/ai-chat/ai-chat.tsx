"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, CircleCheck, Sparkles } from "lucide-react";
import type { DisplayMessage } from "@/lib/ai/display";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { RichText } from "./rich-text";
import { ProposalCard, type Proposal } from "./proposal-card";

const SUGGESTIONS = [
  "Bu hafta reklamlarım nasıl gitti?",
  "Hangi kampanyam daha iyi gidiyor?",
  "Reklamlar randevularıma yansıyor mu?",
  "Mesaj başı maliyetimi nasıl düşürebilirim?",
  "Balayaj için yeni bir kampanya hazırla",
];

const TOOL_LABELS: Record<string, string> = {
  list_campaigns: "Kampanyalara bakılıyor",
  list_adsets: "Reklam setlerine bakılıyor",
  list_ads: "Reklamlara bakılıyor",
  get_insights: "Reklam sonuçları okunuyor",
  get_account_overview: "Hesap bilgisi okunuyor",
  get_salon_bookings_summary: "Salon randevularına bakılıyor",
  list_salon_images: "Salon görsellerine bakılıyor",
  pause_or_resume: "Öneri hazırlanıyor",
  update_budget: "Öneri hazırlanıyor",
  create_campaign_from_template: "Kampanya önerisi hazırlanıyor",
  publish_campaign: "Öneri hazırlanıyor",
};

const ERRORS: Record<string, string> = {
  quota: "Bu ayki asistan kullanım hakkınız doldu. Gelecek ay yeniden açılacak.",
  not_connected: "Reklam hesabınızın bağlantısı aktif değil.",
  locked: "Asistanı kullanmak için yönetici kilidini açın.",
  unauthenticated: "Oturumunuz sona ermiş, lütfen yeniden giriş yapın.",
};

type ServerEvent =
  | { type: "conversation"; id: string }
  | { type: "text"; text: string }
  | { type: "tool"; name: string }
  | { type: "proposal"; id: string; summary: string; amountTry: number | null }
  | { type: "notice"; message: string }
  | { type: "done" };

export function AiChat({
  slug,
  conversationId: initialConversationId,
  initialMessages,
  pendingActions,
}: {
  slug: string;
  conversationId: string | null;
  initialMessages: DisplayMessage[];
  // Bu konuşmada onay bekleyen işlemler (sayfa yenilendiğinde sunucudan)
  pendingActions: Proposal[];
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<DisplayMessage[]>(initialMessages);
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [activity, setActivity] = useState<string | null>(null);
  const [liveProposals, setLiveProposals] = useState<Proposal[]>([]);
  const proposals = [...pendingActions, ...liveProposals.filter((p) => !pendingActions.some((q) => q.id === p.id))];
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, activity]);

  const appendToAssistant = (text: string) =>
    setMessages((prev) => {
      const next = [...prev];
      const last = next[next.length - 1];
      next[next.length - 1] = { ...last, text: last.text + text };
      return next;
    });

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setInput("");
    setBusy(true);
    setActivity("Düşünüyor");
    setMessages((prev) => [...prev, { role: "user", text: message }, { role: "assistant", text: "" }]);

    try {
      const res = await fetch("/api/panel/ai-chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, conversationId, message }),
      });
      if (!res.ok || !res.body) {
        const { error } = (await res.json().catch(() => ({}))) as { error?: string };
        appendToAssistant(ERRORS[error ?? ""] ?? "Asistana ulaşılamadı, lütfen tekrar deneyin.");
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as ServerEvent;
          if (event.type === "conversation") {
            setConversationId(event.id);
            window.history.replaceState(null, "", `?c=${event.id}`);
          } else if (event.type === "text") {
            setActivity(null);
            appendToAssistant(event.text);
          } else if (event.type === "tool") {
            setActivity(TOOL_LABELS[event.name] ?? "Çalışıyor");
          } else if (event.type === "proposal") {
            setLiveProposals((prev) => [...prev, { id: event.id, summary: event.summary, amountTry: event.amountTry }]);
          } else if (event.type === "notice") {
            appendToAssistant(`\n\n_${event.message}_`);
          }
        }
      }
    } catch {
      appendToAssistant("\n\n_Bağlantı koptu, lütfen tekrar deneyin._");
    } finally {
      setBusy(false);
      setActivity(null);
      router.refresh();
    }
  }

  return (
    <div className="flex flex-col rounded-2xl border border-border bg-card">
      <div className="flex items-center gap-2 border-b border-border px-5 py-3">
        <Sparkles className="size-4 text-flame" />
        <p className="font-medium">Reklam asistanı</p>
      </div>

      <div className="max-h-[60vh] min-h-64 space-y-4 overflow-y-auto px-5 py-5">
        {messages.length === 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Reklamlarınızla ilgili istediğinizi sorun. Rakamları doğrudan Meta&apos;dan ve salonunuzun
              randevu kayıtlarından okurum.
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="cursor-pointer rounded-full border border-border bg-background px-3 py-1.5 text-sm transition-colors hover:border-primary/50 hover:text-primary"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) =>
            m.role === "event" ? (
              <p key={i} className="flex items-start justify-center gap-1.5 px-4 text-center text-xs text-muted-foreground">
                <CircleCheck className="mt-px size-3.5 shrink-0" /> {m.text}
              </p>
            ) : (
            <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                  m.role === "user" ? "bg-deep text-cream" : "bg-secondary text-foreground",
                )}
              >
                {m.text ? <RichText text={m.text} /> : <span className="text-muted-foreground">…</span>}
              </div>
            </div>
            ),
          )
        )}
        {proposals.map((p) => (
          <ProposalCard key={p.id} slug={slug} proposal={p} />
        ))}
        {activity ? (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Spinner /> {activity}…
          </p>
        ) : null}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
        className="flex items-end gap-2 border-t border-border p-3"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send(input);
            }
          }}
          rows={1}
          maxLength={2000}
          placeholder="Reklamlarınız hakkında bir şey sorun…"
          aria-label="Mesajınız"
          className="max-h-40 min-h-10 flex-1 resize-none rounded-xl border border-border bg-background px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          aria-label="Gönder"
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? <Spinner /> : <ArrowUp className="size-4" />}
        </button>
      </form>
    </div>
  );
}
