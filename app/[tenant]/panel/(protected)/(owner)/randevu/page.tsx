import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { updateBookingSettings } from "@/lib/panel/operations-actions";
import { parseWorkingHours, WEEKDAYS } from "@/lib/booking/working-hours";
import { getPlatformSubdomainUrl } from "@/lib/tenant/subdomain";
import { Button } from "@/components/ui/button";

const inputClass = "rounded-md border border-border bg-background px-3 py-2 text-sm";

export default async function RandevuAyarlarPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const salon = await getPanelSalon(tenant);
  const supabase = await createClient();

  const { data: settings } = await supabase
    .from("booking_settings")
    .select("*")
    .eq("salon_id", salon.id)
    .maybeSingle();

  const hours = parseWorkingHours(settings?.working_hours);

  return (
    <form action={updateBookingSettings.bind(null, tenant)} className="max-w-2xl space-y-8">
      <section className="space-y-4 rounded-xl border border-border p-5">
        <h2 className="font-heading text-lg font-medium">Online Randevu</h2>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="online_enabled"
            defaultChecked={settings?.online_enabled ?? true}
            className="size-4 accent-primary"
          />
          Müşteriler siteden online randevu alabilsin
        </label>
        <p className="text-xs text-muted-foreground">
          Randevu sayfası: {getPlatformSubdomainUrl(tenant, "/randevu")}
        </p>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">Saat aralığı</span>
            <select
              name="slot_minutes"
              defaultValue={settings?.slot_minutes ?? 30}
              className={`${inputClass} w-full`}
            >
              {[10, 15, 20, 30, 60].map((m) => (
                <option key={m} value={m}>
                  {m} dakika
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">En az kaç dk önceden</span>
            <input
              type="number"
              name="min_notice_minutes"
              min={0}
              defaultValue={settings?.min_notice_minutes ?? 60}
              className={`${inputClass} w-full`}
            />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">En fazla kaç gün ileri</span>
            <input
              type="number"
              name="max_days_ahead"
              min={1}
              max={365}
              defaultValue={settings?.max_days_ahead ?? 30}
              className={`${inputClass} w-full`}
            />
          </label>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-border p-5">
        <h2 className="font-heading text-lg font-medium">Çalışma Saatleri</h2>
        <div className="space-y-2">
          {WEEKDAYS.map(({ iso, label }) => {
            const day = hours[iso];
            return (
              <div key={iso} className="flex flex-wrap items-center gap-3">
                <label className="flex w-32 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name={`is_open_${iso}`}
                    defaultChecked={day !== null}
                    className="size-4 accent-primary"
                  />
                  {label}
                </label>
                <input
                  type="time"
                  name={`open_${iso}`}
                  defaultValue={day?.open ?? "09:00"}
                  className={inputClass}
                />
                <span className="text-muted-foreground">–</span>
                <input
                  type="time"
                  name={`close_${iso}`}
                  defaultValue={day?.close ?? "20:00"}
                  className={inputClass}
                />
              </div>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          İşaretsiz günler kapalı sayılır.
        </p>
      </section>

      <Button type="submit" className="w-full sm:w-auto">
        Kaydet
      </Button>
    </form>
  );
}
