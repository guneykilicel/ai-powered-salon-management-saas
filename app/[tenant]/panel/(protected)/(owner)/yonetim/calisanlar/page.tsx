import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { createEmployee, updateEmployee } from "@/lib/panel/operations-actions";
import { formatTL } from "@/lib/money";
import { Button } from "@/components/ui/button";

const inputClass = "w-full rounded-md border border-border bg-background px-3 py-2 text-sm";

function EmployeeFields({
  e,
}: {
  e?: {
    full_name: string;
    title: string | null;
    phone: string | null;
    monthly_salary: number;
    color: string;
  };
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <label className="space-y-1 text-sm">
        <span className="font-medium">Ad Soyad</span>
        <input name="full_name" required defaultValue={e?.full_name} className={inputClass} />
      </label>
      <label className="space-y-1 text-sm">
        <span className="font-medium">Ünvan</span>
        <input name="title" defaultValue={e?.title ?? ""} placeholder="ör. Kuaför" className={inputClass} />
      </label>
      <label className="space-y-1 text-sm">
        <span className="font-medium">Telefon</span>
        <input name="phone" type="tel" defaultValue={e?.phone ?? ""} className={inputClass} />
      </label>
      <label className="space-y-1 text-sm">
        <span className="font-medium">Aylık maaş (₺)</span>
        <input
          name="monthly_salary"
          inputMode="decimal"
          defaultValue={e?.monthly_salary ?? ""}
          className={inputClass}
        />
      </label>
      <label className="space-y-1 text-sm">
        <span className="font-medium">Takvim rengi</span>
        <input
          name="color"
          type="color"
          defaultValue={e?.color ?? "#a1a1aa"}
          className="h-9 w-full cursor-pointer rounded-md border border-border bg-background"
        />
      </label>
      <label className="space-y-1 text-sm">
        <span className="font-medium">Tablet PIN&apos;i (isteğe bağlı)</span>
        <input
          name="pin"
          type="password"
          inputMode="numeric"
          pattern="[0-9]{4,6}"
          maxLength={6}
          autoComplete="new-password"
          placeholder={e ? "Değiştirmek için yazın" : "4-6 hane"}
          className={inputClass}
        />
      </label>
    </div>
  );
}

export default async function CalisanlarPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const salon = await getPanelSalon(tenant);
  const supabase = await createClient();

  const { data: employees } = await supabase
    .from("employees")
    .select("id, full_name, title, phone, monthly_salary, color, accepts_online, is_active, pin_hash")
    .eq("salon_id", salon.id)
    .order("is_active", { ascending: false })
    .order("sort_order");

  const totalSalary = (employees ?? [])
    .filter((e) => e.is_active)
    .reduce((sum, e) => sum + Number(e.monthly_salary), 0);

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Aktif çalışanların toplam aylık maaşı: <strong>{formatTL(totalSalary)}</strong>.
        Maaşlar her ayın giderlerine otomatik eklenir. PIN tanımlanan çalışan,
        tablette işlem girerken kendi PIN&apos;ini girer.
      </p>

      {employees?.map((e) => (
        <form
          key={e.id}
          action={updateEmployee.bind(null, tenant, e.id)}
          className={`space-y-3 rounded-xl border border-border p-4 ${e.is_active ? "" : "opacity-60"}`}
          style={{ borderLeft: `4px solid ${e.color}` }}
        >
          <EmployeeFields e={{ ...e, monthly_salary: Number(e.monthly_salary) }} />
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="accepts_online" defaultChecked={e.accepts_online} className="size-4 accent-primary" />
              Online randevuda görünsün
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="is_active" defaultChecked={e.is_active} className="size-4 accent-primary" />
              Aktif
            </label>
            {e.pin_hash ? (
              <label className="flex items-center gap-2 text-muted-foreground">
                <input type="checkbox" name="clear_pin" className="size-4 accent-primary" />
                PIN&apos;i kaldır
              </label>
            ) : null}
            <Button type="submit" variant="outline" size="sm" className="ml-auto">
              Kaydet
            </Button>
          </div>
        </form>
      ))}

      <form
        action={createEmployee.bind(null, tenant)}
        className="space-y-3 rounded-xl border border-dashed border-border p-4"
      >
        <h2 className="font-heading text-lg font-medium">Yeni Çalışan</h2>
        <EmployeeFields />
        <div className="flex items-center gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="accepts_online" defaultChecked className="size-4 accent-primary" />
            Online randevuda görünsün
          </label>
          <Button type="submit" className="ml-auto">
            Ekle
          </Button>
        </div>
      </form>
    </div>
  );
}
