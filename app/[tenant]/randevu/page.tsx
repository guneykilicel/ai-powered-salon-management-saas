import Link from "next/link";
import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { getTenantSiteData } from "@/lib/tenant/get-site-data";
import { addDays, localDay } from "@/lib/time";
import { BookingWizard } from "@/components/booking/booking-wizard";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tenant: string }>;
}): Promise<Metadata> {
  const { tenant } = await params;
  const data = await getTenantSiteData(tenant);
  return { title: data ? `Randevu Al · ${data.salon.name}` : "Randevu Al" };
}

export default async function RandevuPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const data = await getTenantSiteData(tenant);
  if (!data) return null; // layout.tsx zaten notFound() çağırdı

  const accent = data.theme.primary_color;
  const header = (
    <header className="space-y-1">
      <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
        ← {data.salon.name}
      </Link>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Online Randevu</h1>
    </header>
  );

  if (!data.bookingEnabled) {
    return (
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-6 px-4 py-10">
        {header}
        <p className="rounded-2xl border border-border p-6 text-muted-foreground">
          Şu an online randevu alınmıyor. Randevu için lütfen salonu arayın
          {data.content.contact.phone ? `: ${data.content.contact.phone}` : "."}
        </p>
      </main>
    );
  }

  // Herkese açık sayfa: sadece online'a açık işlemler ve çalışanlar, ve
  // yalnızca gösterim için gereken alanlar okunuyor.
  const supabase = createAdminClient();
  const [{ data: services }, { data: employees }, { data: settings }, { data: salon }] = await Promise.all([
    supabase
      .from("service_catalog")
      .select("id, name, duration_min, default_price")
      .eq("salon_id", data.salon.id)
      .eq("is_active", true)
      .eq("show_online", true)
      .order("sort_order"),
    supabase
      .from("employees")
      .select("id, full_name")
      .eq("salon_id", data.salon.id)
      .eq("is_active", true)
      .eq("accepts_online", true)
      .order("sort_order"),
    supabase.from("booking_settings").select("max_days_ahead").eq("salon_id", data.salon.id).maybeSingle(),
    supabase.from("salons").select("timezone").eq("id", data.salon.id).single(),
  ]);

  const today = localDay(new Date(), salon?.timezone ?? "Europe/Istanbul");
  const dayCount = Math.min(14, (settings?.max_days_ahead ?? 30) + 1);
  const days = Array.from({ length: dayCount }, (_, i) => addDays(today, i));

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 space-y-8 px-4 py-10">
      {header}
      {!services?.length || !employees?.length ? (
        <p className="rounded-2xl border border-border p-6 text-muted-foreground">
          Online randevu henüz hazırlanıyor. Randevu için lütfen salonu arayın
          {data.content.contact.phone ? `: ${data.content.contact.phone}` : "."}
        </p>
      ) : (
        <BookingWizard
          slug={tenant}
          salonName={data.salon.name}
          services={services.map((s) => ({ ...s, default_price: s.default_price === null ? null : Number(s.default_price) }))}
          employees={employees}
          days={days}
          accent={accent}
        />
      )}
    </main>
  );
}
