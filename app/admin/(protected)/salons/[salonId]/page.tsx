import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  approveMetaAccount,
  assignSalonAdmin,
  removeMetaAccount,
  updateMetaSettings,
  updateSalonStatus,
} from "@/lib/admin/actions";
import { formatTrPhone } from "@/lib/phone";
import { verifyAccess } from "@/lib/meta/accounts";
import { Button } from "@/components/ui/button";

const META_STATUS: Record<string, string> = {
  pending: "Onay bekliyor",
  connected: "Bağlı",
  lost: "Erişim kesildi",
};

const inputClass = "w-full rounded-md border border-border bg-background px-3 py-2 text-sm";

export default async function SalonDetailPage({
  params,
}: {
  params: Promise<{ salonId: string }>;
}) {
  const { salonId } = await params;
  const supabase = await createClient();

  const { data: salon } = await supabase
    .from("salons")
    .select("id, name, slug, status, template_id")
    .eq("id", salonId)
    .maybeSingle();

  if (!salon) {
    notFound();
  }

  const [{ data: domains }, { data: admins }, { data: meta }] = await Promise.all([
    supabase
      .from("salon_domains")
      .select("domain, domain_type, verification_status")
      .eq("salon_id", salonId),
    supabase
      .from("salon_admins")
      .select("user_id, role, created_at")
      .eq("salon_id", salonId),
    supabase.from("salon_meta_accounts").select("*").eq("salon_id", salonId).maybeSingle(),
  ]);

  // Meta yazma yetkisi canlı kontrol edilir (kampanya kurma/düzenleme için şart)
  const metaAccess = meta && meta.status !== "lost" ? await verifyAccess(meta.ad_account_id, meta.page_id) : null;

  const updateStatusWithId = updateSalonStatus.bind(null, salonId);
  const assignAdminWithId = assignSalonAdmin.bind(null, salonId);
  const approveMetaAccountWithId = approveMetaAccount.bind(null, salonId);
  const updateMetaWithId = updateMetaSettings.bind(null, salonId);
  const removeMetaAccountWithId = removeMetaAccount.bind(null, salonId);

  return (
    <div className="max-w-xl space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">{salon.name}</h1>
        <p className="text-muted-foreground">
          {salon.slug} · {salon.template_id}
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="font-medium">Domainler</h2>
        <ul className="space-y-1 text-sm">
          {domains?.map((d) => (
            <li key={d.domain} className="text-muted-foreground">
              {d.domain} — {d.domain_type} ({d.verification_status})
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-medium">Durum</h2>
        <form action={updateStatusWithId} className="flex items-center gap-2">
          <select
            name="status"
            aria-label="Durum"
            defaultValue={salon.status}
            className="rounded-md border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="trial">trial</option>
            <option value="active">active</option>
            <option value="suspended">suspended</option>
          </select>
          <Button type="submit" variant="outline">
            Güncelle
          </Button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">Meta Reklam</h2>
        {!meta ? (
          <p className="text-sm text-muted-foreground">
            Bağlı reklam hesabı yok. Salon sahibi panelde Reklam → Hesabımı bağla adımlarını tamamlamalı.
          </p>
        ) : (
          <>
            <ul className="space-y-1 text-sm text-muted-foreground">
              <li>
                Durum: <span className="font-medium text-foreground">{META_STATUS[meta.status] ?? meta.status}</span>
              </li>
              <li>Reklam hesabı: {meta.ad_account_id}</li>
              <li>Sayfa: {meta.page_id ?? "—"}</li>
              <li>
                {meta.currency ?? "—"} · {meta.timezone ?? "—"} · son kontrol{" "}
                {meta.last_checked_at ? new Date(meta.last_checked_at).toLocaleString("tr-TR") : "—"}
              </li>
            </ul>

            {metaAccess?.ok && !metaAccess.access.adAccount.canWrite ? (
              <div className="space-y-1 rounded-md border border-destructive/40 p-3 text-sm">
                <p className="font-medium text-destructive">Bu hesapta yazma yetkin yok — AI okuyabilir ama kampanya kuramaz/düzenleyemez.</p>
                <p className="text-muted-foreground">
                  Kendi işletme portföyünde: Ayarlar → Hesaplar → Reklam hesapları → {meta.ad_account_id} → Kişi ekle →
                  kendini seç → &quot;Kampanyaları yönet&quot; (ya da tam kontrol).
                </p>
              </div>
            ) : null}
            {metaAccess && !metaAccess.ok ? (
              <p className="text-sm text-destructive">Meta kontrolü: {metaAccess.message}</p>
            ) : null}

            {meta.status === "pending" && (
              <form action={approveMetaAccountWithId} className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                <p>
                  Erişim Meta&apos;dan doğrulandı. Onaylamadan önce bu hesabın gerçekten bu salona ait
                  olduğundan emin ol (Ads Manager&apos;da hesap ve sayfa adına bak).
                </p>
                <Button type="submit">Bağlantıyı onayla</Button>
              </form>
            )}

            <form action={updateMetaWithId} className="grid gap-2 sm:grid-cols-2">
              <label className="space-y-1 text-sm">
                <span>Günlük bütçe tavanı (TL)</span>
                <input name="daily_budget_cap" defaultValue={meta.daily_budget_cap} required className={inputClass} />
              </label>
              <label className="space-y-1 text-sm">
                <span>WhatsApp numarası</span>
                <input name="whatsapp_number" defaultValue={formatTrPhone(meta.whatsapp_number)} placeholder="0532 123 45 67" className={inputClass} />
              </label>
              <label className="space-y-1 text-sm">
                <span>Enlem</span>
                <input name="target_lat" defaultValue={meta.target_lat ?? ""} placeholder="41.0082" className={inputClass} />
              </label>
              <label className="space-y-1 text-sm">
                <span>Boylam</span>
                <input name="target_lng" defaultValue={meta.target_lng ?? ""} placeholder="28.9784" className={inputClass} />
              </label>
              <label className="space-y-1 text-sm">
                <span>Hedef yarıçap (km)</span>
                <input name="target_radius_km" defaultValue={meta.target_radius_km} className={inputClass} />
              </label>
              <div className="flex items-end">
                <Button type="submit" variant="outline" className="w-full">
                  Kaydet
                </Button>
              </div>
            </form>

            <form action={removeMetaAccountWithId}>
              <Button type="submit" variant="destructive" size="sm">
                Bağlantıyı kaldır
              </Button>
            </form>
          </>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">Salon Adminleri</h2>
        {!admins || admins.length === 0 ? (
          <p className="text-sm text-muted-foreground">Henüz admin atanmadı.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {admins.map((a) => (
              <li key={a.user_id} className="text-muted-foreground">
                {a.user_id} — {a.role}
              </li>
            ))}
          </ul>
        )}

        <form action={assignAdminWithId} className="space-y-2">
          <input
            name="user_id"
            placeholder="Kullanıcı UUID'si (Supabase dashboard → Authentication → Users)"
            required
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
          <select
            name="role"
            defaultValue="owner"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="owner">owner</option>
            <option value="manager">manager</option>
          </select>
          <Button type="submit" variant="outline" className="w-full">
            Admin Ata
          </Button>
        </form>
      </section>
    </div>
  );
}
