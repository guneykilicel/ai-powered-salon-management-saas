import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CreateSalonForm } from "@/components/onboarding/create-salon-form";
import { getPlatformSubdomainUrl } from "@/lib/tenant/subdomain";
import { WheelMark } from "@/components/ui/wheel-mark";

export default async function SalonOlusturPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/kaydol");
  }

  const { data: ownedSalons } = await supabase
    .from("salon_admins")
    .select("salons(name, slug)")
    .eq("user_id", user.id);

  return (
    <div className="mx-auto max-w-lg space-y-10 px-4 py-16">
      {ownedSalons && ownedSalons.length > 0 && (
        <div className="space-y-2 rounded-xl border border-border bg-card p-5">
          <h2 className="text-sm font-medium text-muted-foreground">
            Salonlarınız
          </h2>
          <ul className="space-y-1.5 text-sm">
            {ownedSalons.map((row) => {
              const salon = row.salons;
              if (!salon) return null;
              return (
                <li key={salon.slug}>
                  <a
                    href={getPlatformSubdomainUrl(salon.slug, "/panel")}
                    className="font-medium text-primary underline underline-offset-4"
                  >
                    {salon.name} → panele git
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="space-y-3 text-center">
        <WheelMark className="mx-auto size-9 text-primary" />
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Yeni Salon Oluştur
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Salonunuzun adını, adresini ve tasarımını seçin — hemen kendi
            sitenize sahip olun.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-8 shadow-[0_1px_2px_rgba(33,29,25,0.04),0_12px_32px_-16px_rgba(33,29,25,0.18)]">
        <CreateSalonForm />
      </div>
    </div>
  );
}
