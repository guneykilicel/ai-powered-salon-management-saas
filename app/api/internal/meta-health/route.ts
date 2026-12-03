import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyAccess } from "@/lib/meta/accounts";
import { nextMetaStatus } from "@/lib/meta/health";

// Vercel Cron her gün çağırır: onaylı (ve daha önce kopmuş) Meta bağlantılarının
// erişimini doğrular. Salon paylaşımı kaldırdıysa "lost" yapar, panelde
// "yeniden bağla" uyarısı çıkar; erişim geri geldiyse "connected"a döner.
// CRON_SECRET kontrolü keep-alive ile aynı.
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const { data: accounts, error } = await supabase
    .from("salon_meta_accounts")
    .select("salon_id, ad_account_id, page_id, status")
    .in("status", ["connected", "lost"]);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const summary = { checked: 0, connected: 0, lost: 0, unchanged_errors: 0, token_error: false };

  // Sırayla: Standard Access limitleri düşük, paralel istek atmıyoruz.
  for (const acc of accounts) {
    const result = await verifyAccess(acc.ad_account_id, acc.page_id);
    const status = nextMetaStatus(acc.status as "connected" | "lost", result);
    summary.checked++;
    if (!result.ok && result.reason === "token") summary.token_error = true;
    if (!result.ok && status !== "lost") summary.unchanged_errors++;
    if (status === "connected") summary.connected++;
    if (status === "lost") summary.lost++;

    const now = new Date().toISOString();
    await supabase
      .from("salon_meta_accounts")
      .update({
        status,
        ...(result.ok ? { last_checked_at: now } : {}),
        updated_at: now,
      })
      .eq("salon_id", acc.salon_id);

    // Token geçersizse diğer hesapları denemenin anlamı yok
    if (summary.token_error) break;
  }

  return NextResponse.json({ ok: !summary.token_error, ...summary }, { status: summary.token_error ? 503 : 200 });
}
