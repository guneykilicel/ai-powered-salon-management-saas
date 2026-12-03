import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateWheelPrize } from "@/lib/panel/wheel-actions";
import { Button } from "@/components/ui/button";

export default async function CarkAyarlarPage({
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

  const { data: prizes } = await supabase
    .from("wheel_prizes")
    .select("id, label, amount_tl, weight, is_display_only, is_empty, is_active, sort_order")
    .eq("salon_id", salon.id)
    .order("sort_order");

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Çark Ayarları</h1>
        <p className="text-sm text-muted-foreground">
          Her dilimin metnini, tutarını ve kazanılma olasılığını (ağırlık)
          düzenleyebilirsiniz. &quot;Görünür ama asla çıkmasın&quot;
          işaretlenen bir dilim çarkta görünür ama hiçbir zaman kazanılmaz.
        </p>
      </div>

      <div className="space-y-4">
        {!prizes || prizes.length === 0 ? (
          <p className="text-sm text-muted-foreground">Henüz çark dilimi yok.</p>
        ) : null}
        {prizes?.map((p) => {
          const action = updateWheelPrize.bind(null, p.id, tenant);
          return (
            <form
              key={p.id}
              action={action}
              className="space-y-3 rounded-md border border-border p-4"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Dilim Metni</label>
                  <input
                    name="label"
                    defaultValue={p.label}
                    required
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Tutar (TL, opsiyonel)</label>
                  <input
                    name="amount_tl"
                    type="number"
                    defaultValue={p.amount_tl ?? ""}
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">
                    Ağırlık (olasılık — yüksek sayı = daha sık çıkar)
                  </label>
                  <input
                    name="weight"
                    type="number"
                    step="0.1"
                    defaultValue={p.weight}
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex flex-col justify-end gap-2 pb-1.5">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="is_empty"
                      className="accent-primary"
                      defaultChecked={p.is_empty}
                    />
                    &quot;Boş&quot; (kazanç yok) dilimi
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="is_display_only"
                      className="accent-primary"
                      defaultChecked={p.is_display_only}
                    />
                    Görünür ama asla çıkmasın
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="is_active"
                      className="accent-primary"
                      defaultChecked={p.is_active}
                    />
                    Aktif (çarkta görünsün)
                  </label>
                </div>
              </div>
              <Button type="submit" variant="outline" size="sm">
                Kaydet
              </Button>
            </form>
          );
        })}
      </div>
    </div>
  );
}
