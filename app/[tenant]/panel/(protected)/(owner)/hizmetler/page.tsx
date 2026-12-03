import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createService, deleteService, updateService } from "@/lib/panel/actions";
import { ImageUploadField } from "@/components/panel/image-upload-field";
import { Button } from "@/components/ui/button";

export default async function HizmetlerPage({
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

  const { data: services } = await supabase
    .from("services")
    .select("id, name, description, price_text, image_url, sort_order, is_active")
    .eq("salon_id", salon.id)
    .order("sort_order");

  const createAction = createService.bind(null, salon.id, tenant);

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">Hizmetler</h1>

      <div className="space-y-4">
        {services?.map((s) => {
          const updateAction = updateService.bind(null, s.id, tenant);
          const removeAction = deleteService.bind(null, s.id, tenant);
          return (
            <form
              key={s.id}
              action={updateAction}
              className="space-y-3 rounded-md border border-border p-4"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  name="name"
                  defaultValue={s.name}
                  required
                  placeholder="Hizmet adı"
                  className="rounded-md border border-border bg-background px-3 py-2 text-sm"
                />
                <input
                  name="price_text"
                  defaultValue={s.price_text ?? ""}
                  placeholder="Fiyat metni"
                  className="rounded-md border border-border bg-background px-3 py-2 text-sm"
                />
              </div>
              <textarea
                name="description"
                defaultValue={s.description ?? ""}
                placeholder="Açıklama"
                rows={2}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
              <ImageUploadField
                label="Fotoğraf"
                name="image_url"
                defaultValue={s.image_url ?? undefined}
                salonId={salon.id}
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="is_active" defaultChecked={s.is_active} className="accent-primary" />
                  Aktif
                </label>
                <input
                  type="number"
                  name="sort_order"
                  defaultValue={s.sort_order}
                  className="w-20 rounded-md border border-border bg-background px-2 py-1 text-sm"
                />
                <div className="flex gap-2">
                  <Button type="submit" variant="outline" size="sm">
                    Güncelle
                  </Button>
                  <Button
                    type="submit"
                    variant="destructive"
                    size="sm"
                    formAction={removeAction}
                  >
                    Sil
                  </Button>
                </div>
              </div>
            </form>
          );
        })}
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Yeni Hizmet
        </h2>
        <form action={createAction} className="space-y-3 rounded-md border border-border p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              name="name"
              required
              placeholder="Hizmet adı"
              className="rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              name="price_text"
              placeholder="Fiyat metni"
              className="rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <textarea
            name="description"
            placeholder="Açıklama"
            rows={2}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
          <ImageUploadField label="Fotoğraf" name="image_url" salonId={salon.id} />
          <input type="hidden" name="sort_order" value={(services?.length ?? 0) + 1} />
          <Button type="submit" className="w-full">
            Ekle
          </Button>
        </form>
      </div>
    </div>
  );
}
