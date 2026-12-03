import { createAdminClient } from "@/lib/supabase/admin";
import { runTurn } from "./chat";
import { buildToolContext, monthlyTokenLimit, usageMonth } from "./context";
import { REPORT_REQUEST_PREFIX } from "./pending";
import { quotaTokens } from "./pricing";

export const WEEKLY_REPORT_REQUEST = `${REPORT_REQUEST_PREFIX} Geçen 7 günün reklam raporunu hazırla: harcama, gelen mesaj, mesaj başı maliyet ve bir önceki 7 günle karşılaştırma; en iyi ve en kötü giden kampanya; aynı dönemde salonun randevu ve ciro durumu. En fazla 2 somut öneri yaz. Bu otomatik bir rapor: onay kartı gerektiren araçları çağırma, önerileri yalnız yaz. Kısa tut.`;

export type WeeklyResult = { salonId: string; status: "ok" | "skipped_quota" | "error"; error?: string };

// Pazartesi sabahı her onaylı Meta bağlantısı için bir "Haftalık rapor"
// konuşması açar ve AI'ya raporu yazdırır. Konuşma okunana kadar panelde
// rozet gösterir (ai_conversations.unread).
export async function runWeeklyReports(): Promise<WeeklyResult[]> {
  const admin = createAdminClient();
  const { data: accounts, error } = await admin
    .from("salon_meta_accounts")
    .select("*, salons(id, name, timezone, status)")
    .eq("status", "connected");
  if (error) throw new Error(error.message);

  const results: WeeklyResult[] = [];
  for (const account of accounts ?? []) {
    const salon = account.salons;
    if (!salon || salon.status === "suspended") continue;

    const { data: usage } = await admin
      .from("ai_usage")
      .select("input_tokens, output_tokens, cache_read_tokens, cache_write_tokens")
      .eq("salon_id", salon.id)
      .eq("month", usageMonth())
      .maybeSingle();
    const used = usage ? quotaTokens(usage) : 0;
    if (used >= monthlyTokenLimit()) {
      results.push({ salonId: salon.id, status: "skipped_quota" });
      continue;
    }

    try {
      const title = `Haftalık rapor — ${new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: salon.timezone }).format(new Date())}`;
      const { data: conv, error: convError } = await admin
        .from("ai_conversations")
        .insert({ salon_id: salon.id, kind: "weekly_report", title, unread: true })
        .select("id")
        .single();
      if (convError) throw new Error(convError.message);
      await runTurn({
        ctx: buildToolContext(salon, account),
        conversationId: conv.id,
        userText: WEEKLY_REPORT_REQUEST,
        emit: () => {},
        readOnly: true,
      });
      results.push({ salonId: salon.id, status: "ok" });
    } catch (e) {
      results.push({ salonId: salon.id, status: "error", error: e instanceof Error ? e.message : String(e) });
    }
  }
  return results;
}
