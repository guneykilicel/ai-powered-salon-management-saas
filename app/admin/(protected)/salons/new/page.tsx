import { createSalon } from "@/lib/admin/actions";
import { TEMPLATE_CATALOG } from "@/lib/templates/catalog";
import { Button } from "@/components/ui/button";

export default function NewSalonPage() {
  return (
    <div className="max-w-md space-y-6">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">Yeni Salon</h1>

      <form action={createSalon} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="name">
            Salon Adı
          </label>
          <input
            id="name"
            name="name"
            required
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="slug">
            Slug (subdomain)
          </label>
          <input
            id="slug"
            name="slug"
            required
            pattern="[a-z0-9-]+"
            title="Sadece küçük harf, rakam ve tire"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
          <p className="text-xs text-muted-foreground">
            Örn: xkuafor → xkuafor.localhost:3000 adresinden erişilir.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="template_id">
            Şablon
          </label>
          <select
            id="template_id"
            name="template_id"
            required
            defaultValue=""
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="" disabled>
              Seçin
            </option>
            {TEMPLATE_CATALOG.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label} ({t.designRef})
              </option>
            ))}
          </select>
        </div>

        <Button type="submit" className="w-full">
          Salonu Oluştur
        </Button>
      </form>
    </div>
  );
}
