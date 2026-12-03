import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { getPanelAccess } from "@/lib/panel/tablet-mode";
import { enableTabletMode, setOwnerPin } from "@/lib/panel/security-actions";
import { Suspense } from "react";
import { ActionToast } from "@/components/panel/action-toast";
import { Button } from "@/components/ui/button";

const ERRORS: Record<string, string> = {
  invalid: "PIN 4-6 haneli rakamlardan oluşmalı.",
  mismatch: "PIN'ler birbiriyle eşleşmiyor.",
  no_pin: "Tablet modunu açmadan önce bir sahip PIN'i belirleyin.",
};

const inputClass =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm tracking-widest";

export default async function GuvenlikPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { tenant } = await params;
  const { error } = await searchParams;
  const salon = await getPanelSalon(tenant);
  const access = await getPanelAccess(salon.id);

  const supabase = await createClient();
  const { data: sec } = await supabase
    .from("salon_security")
    .select("owner_pin_hash")
    .eq("salon_id", salon.id)
    .maybeSingle();
  const hasPin = Boolean(sec?.owner_pin_hash);

  return (
    <div className="max-w-xl space-y-8">
      <Suspense fallback={null}>
        <ActionToast errorMessage={error ? ERRORS[error] : null} />
      </Suspense>

      <section className="space-y-3 rounded-xl border border-border p-5">
        <div>
          <h2 className="font-heading text-lg font-medium">Sahip PIN&apos;i</h2>
          <p className="text-sm text-muted-foreground">
            {hasPin
              ? "PIN tanımlı. Değiştirmek için yeni PIN girin."
              : "Henüz PIN yok. Tablet modunu kullanmak için 4-6 haneli bir PIN belirleyin."}
          </p>
        </div>
        <form action={setOwnerPin.bind(null, tenant)} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            name="pin"
            type="password"
            inputMode="numeric"
            pattern="[0-9]{4,6}"
            maxLength={6}
            required
            autoComplete="new-password"
            placeholder="Yeni PIN"
            className={inputClass}
          />
          <input
            name="pin_confirm"
            type="password"
            inputMode="numeric"
            pattern="[0-9]{4,6}"
            maxLength={6}
            required
            autoComplete="new-password"
            placeholder="PIN tekrar"
            className={inputClass}
          />
          <Button type="submit">Kaydet</Button>
        </form>
      </section>

      <section className="space-y-3 rounded-xl border border-border p-5">
        <div>
          <h2 className="font-heading text-lg font-medium">Tablet Modu</h2>
          <p className="text-sm text-muted-foreground">
            Dükkândaki ortak tablette açın. Tablet modunda çalışanlar sadece
            günlük ekranı (müşteriler, işlem girişi, kasa, randevular) görür;
            Site, Randevu ayarları ve Yönetim için sahip PIN&apos;i istenir.
            Bu ayar sadece bu cihaz için geçerlidir; üst menüdeki &quot;Tablet ekranına geç&quot; düğmesiyle de açılır.
          </p>
        </div>
        {access.tabletMode ? (
          <p className="text-sm font-medium text-primary">
            Bu cihaz tablet modunda. Çıkmak için üst menüdeki &quot;Tablet
            ekranından çık&quot; düğmesine basıp bu PIN&apos;i girin.
          </p>
        ) : (
          <form action={enableTabletMode.bind(null, tenant)}>
            <Button type="submit" variant="outline" disabled={!hasPin}>
              Bu cihazda tablet modunu aç
            </Button>
          </form>
        )}
      </section>
    </div>
  );
}
