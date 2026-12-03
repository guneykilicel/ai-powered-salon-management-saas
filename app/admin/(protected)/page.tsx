import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { buttonVariants } from "@/components/ui/button-variants";
import { monthlyTokenLimit, usageMonth } from "@/lib/ai/context";
import { estimateCostUsd, formatUsd, quotaTokens } from "@/lib/ai/pricing";

export default async function AdminDashboard() {
  const supabase = await createClient();
  const { data: salons } = await supabase
    .from("salons")
    .select("id, name, slug, status, template_id")
    .order("created_at", { ascending: false });

  // Pilot: AI maliyeti platformda — bu ayın salon bazlı kullanımı
  const { data: usage } = await supabase
    .from("ai_usage")
    .select("salon_id, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens")
    .eq("month", usageMonth());
  const limit = monthlyTokenLimit();
  const usageRows = (usage ?? [])
    .map((u) => ({ ...u, name: salons?.find((s) => s.id === u.salon_id)?.name ?? u.salon_id, cost: estimateCostUsd(u) }))
    .sort((a, b) => b.cost - a.cost);
  const totalCost = usageRows.reduce((t, u) => t + u.cost, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Salonlar</h1>
        <Link href="/admin/salons/new" className={buttonVariants()}>
          Yeni Salon
        </Link>
      </div>

      {!salons || salons.length === 0 ? (
        <p className="text-muted-foreground">Henüz salon yok.</p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="px-4 py-2 font-medium">Ad</th>
                <th className="px-4 py-2 font-medium">Slug</th>
                <th className="px-4 py-2 font-medium">Durum</th>
                <th className="px-4 py-2 font-medium">Şablon</th>
              </tr>
            </thead>
            <tbody>
              {salons.map((salon) => (
                <tr key={salon.id} className="border-t border-border">
                  <td className="px-4 py-2">
                    <Link
                      href={`/admin/salons/${salon.id}`}
                      className="underline underline-offset-4"
                    >
                      {salon.name}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-muted-foreground">{salon.slug}</td>
                  <td className="px-4 py-2">{salon.status}</td>
                  <td className="px-4 py-2 text-muted-foreground">
                    {salon.template_id}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold">
          AI kullanımı (bu ay) — tahmini toplam {formatUsd(totalCost)}
        </h2>
        {usageRows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Bu ay AI asistanı kullanılmadı.</p>
        ) : (
          <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="px-4 py-2 font-medium">Salon</th>
                  <th className="px-4 py-2 font-medium">Kota kullanımı</th>
                  <th className="px-4 py-2 font-medium">Önbellekten okunan</th>
                  <th className="px-4 py-2 font-medium">Tahmini maliyet</th>
                </tr>
              </thead>
              <tbody>
                {usageRows.map((u) => (
                  <tr key={u.salon_id} className="border-t border-border">
                    <td className="px-4 py-2">{u.name}</td>
                    <td className="px-4 py-2 tabular-nums">
                      {quotaTokens(u).toLocaleString("tr-TR")} / {limit.toLocaleString("tr-TR")} token (
                      {Math.round((quotaTokens(u) / limit) * 100)}%)
                    </td>
                    <td className="px-4 py-2 tabular-nums text-muted-foreground">{u.cache_read_tokens.toLocaleString("tr-TR")}</td>
                    <td className="px-4 py-2 tabular-nums">{formatUsd(u.cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
