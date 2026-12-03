import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, CircleAlert, Clock, Megaphone } from "lucide-react";
import { getPanelSalon } from "@/lib/panel/salon";
import { AD_ACCOUNT_STATUS_LABELS, getSalonMetaAccount, verifyAccess } from "@/lib/meta/accounts";
import { fillDays, getDailyInsights, getInsightsSummary, type InsightsSummary } from "@/lib/meta/insights";
import { formatTL } from "@/lib/money";
import { ActionToast } from "@/components/panel/action-toast";
import { DailyBarChart } from "@/components/panel/charts/daily-bar-chart";
import { AiChat } from "@/components/panel/ai-chat/ai-chat";
import { toDisplayMessages } from "@/lib/ai/display";
import { PENDING_TTL_MS } from "@/lib/ai/pending";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function ReklamPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ c?: string }>;
}) {
  const { tenant } = await params;
  const { c } = await searchParams;
  const salon = await getPanelSalon(tenant);
  const account = await getSalonMetaAccount(salon.id);

  return (
    <div className="max-w-3xl space-y-8">
      <Suspense fallback={null}>
        <ActionToast savedMessage="Erişim doğrulandı" />
      </Suspense>
      <h1 className="font-heading text-2xl font-semibold tracking-tight">Reklam</h1>

      {!account ? (
        <NotConnected />
      ) : account.status === "pending" ? (
        <Pending adAccountId={account.ad_account_id} />
      ) : account.status === "lost" ? (
        <Lost />
      ) : (
        <Connected
          slug={tenant}
          salonId={salon.id}
          conversationId={c ?? null}
          adAccountId={account.ad_account_id}
          pageId={account.page_id}
        />
      )}
    </div>
  );
}

function NotConnected() {
  return (
    <div className="space-y-4 rounded-2xl bg-deep p-6 text-cream sm:p-8">
      <Megaphone className="size-7 text-sage" />
      <div className="space-y-2">
        <p className="font-heading text-2xl font-semibold tracking-tight">
          Reklamlarınızı yapay zekayla yönetin
        </p>
        <p className="max-w-md text-cream/80">
          Facebook ve Instagram reklam hesabınızı bağlayın; reklamlarınızın nasıl gittiğini
          istediğiniz an sorun, yeni kampanyaları birlikte kuralım. Her harcama sizin onayınızla
          yapılır.
        </p>
      </div>
      <Link
        href="/panel/reklam/baglan"
        className="inline-flex items-center gap-2 rounded-full bg-cream px-5 py-2.5 font-medium text-deep"
      >
        Hesabımı bağla <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}

function Pending({ adAccountId }: { adAccountId: string }) {
  return (
    <div className="space-y-3 rounded-xl border border-border p-5">
      <div className="flex items-center gap-2">
        <Clock className="size-5 text-amber-600" />
        <p className="font-medium">Onay bekleniyor</p>
      </div>
      <p className="text-sm text-muted-foreground">
        <span className="font-mono">{adAccountId}</span> numaralı reklam hesabınıza erişimimiz
        doğrulandı. Ekibimiz bağlantıyı onayladığında reklam ekranınız burada açılacak.
      </p>
      <Link href="/panel/reklam/baglan" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
        Bilgileri değiştir
      </Link>
    </div>
  );
}

function Lost() {
  return (
    <div className="space-y-3 rounded-xl border border-destructive/40 p-5">
      <div className="flex items-center gap-2">
        <CircleAlert className="size-5 text-destructive" />
        <p className="font-medium">Reklam hesabınıza erişimimiz kesildi</p>
      </div>
      <p className="text-sm text-muted-foreground">
        Reklam hesabınızın ya da Facebook sayfanızın bizimle paylaşımı kaldırılmış görünüyor.
        Paylaşımı yeniden yapıp tekrar kontrol edin.
      </p>
      <Link
        href="/panel/reklam/baglan"
        className="inline-flex items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        Yeniden bağla <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}

async function Connected({
  slug,
  salonId,
  conversationId,
  adAccountId,
  pageId,
}: {
  slug: string;
  salonId: string;
  conversationId: string | null;
  adAccountId: string;
  pageId: string | null;
}) {
  // Hesap/sayfa adı tabloda tutulmuyor; her açılışta Meta'dan okunur. Bu aynı
  // zamanda günlük sağlık kontrolünü beklemeden kopmayı fark etmeyi sağlar.
  const today = istanbulDay(0);
  const [result, stats, chat] = await Promise.all([
    verifyAccess(adAccountId, pageId),
    Promise.all([
      getInsightsSummary(adAccountId, "last_7d"),
      getInsightsSummary(adAccountId, "last_30d"),
      getDailyInsights(adAccountId, "last_30d"),
    ]).catch(() => null),
    loadChat(salonId, conversationId),
  ]);

  return (
    <div className="space-y-6">
      {result.ok ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border p-4">
            <p className="text-sm text-muted-foreground">Reklam hesabı</p>
            <p className="font-medium">{result.access.adAccount.name}</p>
            <p className="text-xs text-muted-foreground">
              {AD_ACCOUNT_STATUS_LABELS[result.access.adAccount.status] ?? "Bilinmeyen durum"} ·{" "}
              {result.access.adAccount.currency}
            </p>
          </div>
          <div className="rounded-xl border border-border p-4">
            <p className="text-sm text-muted-foreground">Facebook sayfası</p>
            <p className="font-medium">{result.access.page?.name ?? "—"}</p>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          <p>{result.message}</p>
        </div>
      )}

      {stats ? <SummaryRow title="Son 7 gün" s={stats[0]} /> : null}

      <section className="space-y-2">
        <AiChat
          // Onay/ret sonrası sayfa yenilenince yeni not ve kartlarla yeniden kurulur
          key={`${chat.conversationId ?? "new"}:${chat.messages.length}:${chat.pending.length}`}
          slug={slug}
          conversationId={chat.conversationId}
          initialMessages={chat.messages}
          pendingActions={chat.pending}
        />
        {chat.conversations.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link href="/panel/reklam" className="rounded-full border border-border px-3 py-1 hover:border-primary/50 hover:text-primary">
              + Yeni sohbet
            </Link>
            {chat.conversations.map((conv) => (
              <Link
                key={conv.id}
                href={`/panel/reklam?c=${conv.id}`}
                className={
                  conv.id === chat.conversationId
                    ? "rounded-full bg-secondary px-3 py-1 font-medium"
                    : "rounded-full px-3 py-1 text-muted-foreground hover:text-foreground"
                }
              >
                {conv.kind === "weekly_report" ? "📊 " : ""}
                {conv.title}
                {conv.unread && conv.id !== chat.conversationId ? (
                  <span className="ml-1.5 rounded-full bg-flame px-1.5 text-[10px] font-semibold text-white">Yeni</span>
                ) : null}
              </Link>
            ))}
          </div>
        ) : null}
      </section>

      {stats ? (
        <>
          <SummaryRow title="Son 30 gün" s={stats[1]} />
          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Günlük harcama (son 30 gün)
            </h2>
            <DailyBarChart
              data={fillDays(stats[2], istanbulDay(-30), istanbulDay(-1)).map((d) => ({ day: d.day, total: d.spend }))}
              avg={stats[1].spend / 30}
              today={today}
              emptyLabel="Harcama yok"
            />
          </section>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Reklam istatistikleri şu an Meta&apos;dan alınamadı.</p>
      )}
    </div>
  );
}

// Son sohbetler ve seçili sohbetin geçmişi. Salon yetkisi sayfada
// getPanelSalon ile (RLS) doğrulandı; konuşma salon_id ile ayrıca sınırlanır.
async function loadChat(salonId: string, conversationId: string | null) {
  const admin = createAdminClient();
  const { data: conversations } = await admin
    .from("ai_conversations")
    .select("id, title, kind, unread")
    .eq("salon_id", salonId)
    .order("updated_at", { ascending: false })
    .limit(8);
  const selected = conversationId ? conversations?.find((c) => c.id === conversationId) : undefined;
  if (!selected) return { conversations: conversations ?? [], conversationId: null, messages: [], pending: [] };
  // Açılan rapor okunmuş sayılır (menü rozeti bir sonraki yüklemede kalkar)
  if (selected.unread) await admin.from("ai_conversations").update({ unread: false }).eq("id", selected.id);

  const [{ data: rows }, { data: pending }] = await Promise.all([
    admin.from("ai_messages").select("role, content").eq("conversation_id", selected.id).eq("salon_id", salonId).order("id"),
    admin
      .from("ai_pending_actions")
      .select("id, summary, amount_try")
      .eq("conversation_id", selected.id)
      .eq("salon_id", salonId)
      .eq("status", "pending")
      .is("decided_at", null)
      .gte("created_at", new Date(Date.now() - PENDING_TTL_MS).toISOString())
      .order("created_at"),
  ]);
  return {
    conversations: conversations ?? [],
    conversationId: selected.id,
    messages: toDisplayMessages(rows ?? []),
    pending: (pending ?? []).map((p) => ({ id: p.id, summary: p.summary, amountTry: p.amount_try === null ? null : Number(p.amount_try) })),
  };
}

function SummaryRow({ title, s }: { title: string; s: InsightsSummary }) {
  const items = [
    { label: "Harcama", value: formatTL(s.spend) },
    { label: "Ulaşılan kişi", value: s.reach.toLocaleString("tr-TR") },
    { label: "Gelen mesaj", value: s.messages.toLocaleString("tr-TR") },
    { label: "Mesaj başı", value: s.costPerMessage === null ? "—" : formatTL(s.costPerMessage) },
  ];
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((i) => (
          <div key={i.label} className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{i.label}</p>
            <p className="mt-1 font-heading text-xl font-semibold tabular-nums">{i.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// Bugüne göre gün kaydırması (İstanbul saatiyle) → YYYY-MM-DD
function istanbulDay(offset: number): string {
  const d = new Date(Date.now() + offset * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(d);
}
