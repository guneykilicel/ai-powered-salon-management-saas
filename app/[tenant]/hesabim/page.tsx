import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTenantSiteData } from "@/lib/tenant/get-site-data";
import { SignOutButton } from "./sign-out-button";
import { buttonVariants } from "@/components/ui/button-variants";

export default async function HesabimPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/giris");
  }

  const site = await getTenantSiteData(tenant);
  if (!site) notFound();

  const { data: spins } = await supabase
    .from("wheel_spins")
    .select("id, prize_label, amount_tl, spun_at, redeemed")
    .eq("salon_id", site.salon.id)
    .eq("user_id", user.id)
    .order("spun_at", { ascending: false });

  return (
    <div className="mx-auto max-w-md space-y-8 px-6 py-16">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Hesabım</h1>
        <p className="text-zinc-600">{user.email}</p>
      </div>

      <Link href="/#cark" className={buttonVariants()}>
        Çarkı Çevir
      </Link>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Çark Geçmişim
        </h2>
        {!spins || spins.length === 0 ? (
          <p className="text-sm text-zinc-400">Henüz çark çevirmediniz.</p>
        ) : (
          <ul className="space-y-2">
            {spins.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm"
              >
                <div>
                  <p className="font-medium">
                    {s.amount_tl ? `${s.amount_tl} TL` : s.prize_label}
                  </p>
                  <p className="text-xs text-zinc-400">
                    {new Date(s.spun_at).toLocaleDateString("tr-TR")}
                  </p>
                </div>
                {s.amount_tl != null && (
                  <span
                    className={
                      s.redeemed
                        ? "text-xs text-zinc-400"
                        : "text-xs font-medium text-emerald-600"
                    }
                  >
                    {s.redeemed ? "Kullanıldı" : "Kullanılabilir"}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <SignOutButton />
    </div>
  );
}
