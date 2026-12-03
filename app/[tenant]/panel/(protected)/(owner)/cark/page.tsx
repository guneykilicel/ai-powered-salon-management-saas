import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { markSpinRedeemed } from "@/lib/panel/wheel-actions";
import { Button } from "@/components/ui/button";

export default async function PanelCarkPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const supabase = await createClient();

  const { data: salon } = await supabase
    .from("salons")
    .select("id")
    .eq("slug", tenant)
    .maybeSingle();

  if (!salon) notFound();

  const { data: spins, error } = await supabase.rpc("get_salon_wheel_spins", {
    p_salon_id: salon.id,
  });

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Çark Kayıtları</h1>
        <Link
          href="/panel/cark/ayarlar"
          className="text-sm underline underline-offset-4"
        >
          Çark Ayarları
        </Link>
      </div>

      {error && <p className="text-sm text-destructive">{error.message}</p>}

      {!spins || spins.length === 0 ? (
        <p className="text-muted-foreground">Henüz kimse çark çevirmedi.</p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="px-4 py-2 font-medium">Ad Soyad</th>
                <th className="px-4 py-2 font-medium">Telefon</th>
                <th className="px-4 py-2 font-medium">Ödül</th>
                <th className="px-4 py-2 font-medium">Tarih</th>
                <th className="px-4 py-2 font-medium">Durum</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {spins.map((s) => {
                const redeemAction = markSpinRedeemed.bind(null, s.id, tenant);
                return (
                  <tr key={s.id} className="border-t border-border">
                    <td className="px-4 py-2">{s.customer_name}</td>
                    <td className="px-4 py-2">{s.customer_phone}</td>
                    <td className="px-4 py-2">
                      {s.amount_tl ? `${s.amount_tl} TL` : s.prize_label}
                    </td>
                    <td className="px-4 py-2 text-muted-foreground">
                      {new Date(s.spun_at).toLocaleDateString("tr-TR")}
                    </td>
                    <td className="px-4 py-2">
                      {s.redeemed ? "Kullanıldı" : "Bekliyor"}
                    </td>
                    <td className="px-4 py-2">
                      {!s.redeemed && s.amount_tl != null && (
                        <form action={redeemAction}>
                          <Button type="submit" variant="outline" size="sm">
                            Kullanıldı işaretle
                          </Button>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
