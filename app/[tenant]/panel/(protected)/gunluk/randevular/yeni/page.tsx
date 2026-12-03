import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { localDay } from "@/lib/time";
import { AppointmentForm } from "@/components/booking/appointment-form";

export default async function YeniRandevuPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ gun?: string }>;
}) {
  const { tenant } = await params;
  const { gun } = await searchParams;
  const salon = await getPanelSalon(tenant);
  const supabase = await createClient();
  const today = localDay(new Date(), salon.timezone);

  const [{ data: services }, { data: employees }] = await Promise.all([
    supabase
      .from("service_catalog")
      .select("id, name, duration_min")
      .eq("salon_id", salon.id)
      .eq("is_active", true)
      .order("sort_order"),
    supabase
      .from("employees")
      .select("id, full_name, color")
      .eq("salon_id", salon.id)
      .eq("is_active", true)
      .order("sort_order"),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">Yeni Randevu</h1>
      {!employees?.length ? (
        <p className="text-muted-foreground">Randevu verebilmek için önce Yönetim → Çalışanlar&apos;dan çalışan ekleyin.</p>
      ) : (
        <AppointmentForm
          slug={tenant}
          services={services ?? []}
          employees={employees}
          initialDay={gun && gun >= today ? gun : today}
          today={today}
        />
      )}
    </div>
  );
}
