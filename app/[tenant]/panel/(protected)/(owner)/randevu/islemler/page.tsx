import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import {
  createCatalogService,
  deleteCatalogService,
  updateCatalogService,
} from "@/lib/panel/operations-actions";
import { Button } from "@/components/ui/button";

const inputClass = "rounded-md border border-border bg-background px-2.5 py-1.5 text-sm";

export default async function IslemlerPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const salon = await getPanelSalon(tenant);
  const supabase = await createClient();

  const { data: services } = await supabase
    .from("service_catalog")
    .select("*")
    .eq("salon_id", salon.id)
    .order("sort_order");

  return (
    <div className="space-y-6">
      <p className="max-w-2xl text-sm text-muted-foreground">
        Müşteriye yapılan işlemler. <strong>Sistem fiyatı</strong> girilirse çalışan
        işlem eklerken bu fiyata tek dokunuşla basabilir ya da kendi fiyatını
        yazabilir; boş bırakılırsa fiyatı çalışan girer. Süre online randevuda
        boş saat hesabında kullanılır.
      </p>

      <div className="overflow-x-auto">
        <div className="min-w-[720px] space-y-2">
          <div className="grid grid-cols-[2fr_1fr_1fr_56px_56px_70px_130px] gap-2 px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <span>İşlem</span>
            <span>Sistem fiyatı (₺)</span>
            <span>Süre (dk)</span>
            <span className="text-center">Online</span>
            <span className="text-center">Aktif</span>
            <span>Sıra</span>
            <span />
          </div>
          {services?.map((s) => (
            <form
              key={s.id}
              action={updateCatalogService.bind(null, tenant, s.id)}
              className="grid grid-cols-[2fr_1fr_1fr_56px_56px_70px_130px] items-center gap-2 rounded-md border border-border p-2"
            >
              <input name="name" defaultValue={s.name} required className={inputClass} />
              <input
                name="default_price"
                inputMode="decimal"
                defaultValue={s.default_price ?? ""}
                placeholder="—"
                className={inputClass}
              />
              <input
                type="number"
                name="duration_min"
                min={5}
                max={600}
                defaultValue={s.duration_min}
                className={inputClass}
              />
              <input
                type="checkbox"
                name="show_online"
                defaultChecked={s.show_online}
                className="mx-auto size-4 accent-primary"
              />
              <input
                type="checkbox"
                name="is_active"
                defaultChecked={s.is_active}
                className="mx-auto size-4 accent-primary"
              />
              <input
                type="number"
                name="sort_order"
                defaultValue={s.sort_order}
                className={inputClass}
              />
              <div className="flex gap-1">
                <Button type="submit" variant="outline" size="sm">
                  Kaydet
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  size="sm"
                  formAction={deleteCatalogService.bind(null, tenant, s.id)}
                >
                  Sil
                </Button>
              </div>
            </form>
          ))}
        </div>
      </div>

      <form
        action={createCatalogService.bind(null, tenant)}
        className="flex max-w-3xl flex-wrap items-end gap-3 rounded-xl border border-dashed border-border p-4"
      >
        <label className="flex-1 space-y-1 text-sm">
          <span className="font-medium">Yeni işlem</span>
          <input name="name" required placeholder="ör. Saç Botoksu" className={`${inputClass} w-full`} />
        </label>
        <label className="w-32 space-y-1 text-sm">
          <span className="font-medium">Fiyat (₺)</span>
          <input name="default_price" inputMode="decimal" className={`${inputClass} w-full`} />
        </label>
        <label className="w-24 space-y-1 text-sm">
          <span className="font-medium">Süre</span>
          <input type="number" name="duration_min" defaultValue={30} className={`${inputClass} w-full`} />
        </label>
        <input type="hidden" name="show_online" value="on" />
        <input type="hidden" name="sort_order" value={(services?.length ?? 0) + 1} />
        <Button type="submit">Ekle</Button>
      </form>
    </div>
  );
}
