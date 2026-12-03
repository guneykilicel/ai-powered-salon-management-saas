import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { getPanelSalon } from "@/lib/panel/salon";
import { getPanelAccess, UNLOCK_MINUTES } from "@/lib/panel/tablet-mode";
import { exitTabletMode, unlockWithPin } from "@/lib/panel/security-actions";
import { Button } from "@/components/ui/button";
import { ActionToast } from "@/components/panel/action-toast";

const ERRORS: Record<string, string> = {
  wrong: "PIN hatalı.",
  locked: "Çok fazla hatalı deneme. Birkaç dakika sonra tekrar deneyin.",
  no_pin: "Sahip PIN'i tanımlı değil.",
};

export default async function KilitPage({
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

  if (!access.tabletMode || access.ownerUnlocked) redirect("/panel");

  const unlock = unlockWithPin.bind(null, tenant);
  const exit = exitTabletMode.bind(null, tenant);

  return (
    <div className="mx-auto max-w-sm space-y-6 py-8 text-center">
      <Lock className="mx-auto size-10 text-primary" />
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Yönetici Girişi</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Bu cihaz tablet modunda. Site, Randevu ayarları ve Yönetim için sahip
          PIN&apos;ini girin ({UNLOCK_MINUTES} dakika açık kalır).
        </p>
      </div>

      <Suspense fallback={null}>
        <ActionToast errorMessage={error ? ERRORS[error] : null} />
      </Suspense>

      <form action={unlock} className="space-y-3">
        <input
          name="pin"
          type="password"
          inputMode="numeric"
          pattern="[0-9]{4,6}"
          maxLength={6}
          required
          autoFocus
          autoComplete="off"
          placeholder="••••"
          className="w-full rounded-lg border border-border bg-background px-4 py-3 text-center text-2xl tracking-[0.5em]"
        />
        <Button type="submit" className="h-12 w-full text-base">
          Kilidi Aç
        </Button>
        <Button
          type="submit"
          variant="ghost"
          formAction={exit}
          className="w-full text-muted-foreground"
        >
          Tablet modundan çık
        </Button>
      </form>
    </div>
  );
}
