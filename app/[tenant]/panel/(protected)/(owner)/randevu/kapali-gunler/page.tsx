import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { addClosedDate, deleteClosedDate } from "@/lib/panel/operations-actions";
import { Button } from "@/components/ui/button";

const inputClass = "rounded-md border border-border bg-background px-3 py-2 text-sm";

export default async function KapaliGunlerPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const salon = await getPanelSalon(tenant);
  const supabase = await createClient();

  const today = new Date().toLocaleDateString("en-CA", { timeZone: salon.timezone });
  const [{ data: dates }, { data: employees }] = await Promise.all([
    supabase
      .from("closed_dates")
      .select("id, date, reason, employee_id")
      .eq("salon_id", salon.id)
      .gte("date", today)
      .order("date"),
    supabase
      .from("employees")
      .select("id, full_name")
      .eq("salon_id", salon.id)
      .eq("is_active", true)
      .order("sort_order"),
  ]);
  const employeeName = new Map(employees?.map((e) => [e.id, e.full_name]));

  return (
    <div className="max-w-2xl space-y-6">
      <p className="text-sm text-muted-foreground">
        Tatil, bayram ya da izin günleri. Salon kapalıysa o gün online randevu
        alınamaz; sadece bir çalışan izinliyse o çalışana randevu verilmez.
      </p>

      <form
        action={addClosedDate.bind(null, tenant)}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-border p-4"
      >
        <label className="space-y-1 text-sm">
          <span className="font-medium">Tarih</span>
          <input type="date" name="date" min={today} required className={`${inputClass} block`} />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Kim</span>
          <select name="employee_id" className={`${inputClass} block`}>
            <option value="">Tüm salon kapalı</option>
            {employees?.map((e) => (
              <option key={e.id} value={e.id}>
                {e.full_name} izinli
              </option>
            ))}
          </select>
        </label>
        <label className="flex-1 space-y-1 text-sm">
          <span className="font-medium">Açıklama</span>
          <input name="reason" placeholder="ör. Bayram" className={`${inputClass} block w-full`} />
        </label>
        <Button type="submit">Ekle</Button>
      </form>

      <ul className="divide-y divide-border rounded-xl border border-border">
        {!dates?.length ? (
          <li className="p-4 text-sm text-muted-foreground">Yaklaşan kapalı gün yok.</li>
        ) : null}
        {dates?.map((d) => (
          <li key={d.id} className="flex items-center justify-between gap-3 p-3 text-sm">
            <span>
              <strong>
                {new Date(`${d.date}T12:00:00`).toLocaleDateString("tr-TR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </strong>
              {" · "}
              {d.employee_id ? `${employeeName.get(d.employee_id) ?? "Çalışan"} izinli` : "Salon kapalı"}
              {d.reason ? ` · ${d.reason}` : ""}
            </span>
            <form action={deleteClosedDate.bind(null, tenant, d.id)}>
              <Button type="submit" variant="ghost" size="sm">
                Kaldır
              </Button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
