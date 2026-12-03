import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, TriangleAlert } from "lucide-react";
import { getPanelSalon } from "@/lib/panel/salon";
import { getSalonMetaAccount } from "@/lib/meta/accounts";
import { connectMetaAccount } from "@/lib/meta/actions";
import { ActionToast } from "@/components/panel/action-toast";
import { Button } from "@/components/ui/button";

const ERRORS: Record<string, string> = {
  invalid_id: "Reklam hesabı ya da sayfa numarası geçersiz. Yalnız rakamları girin.",
  taken: "Bu reklam hesabı başka bir salona bağlı.",
  no_ad_account_access: "Reklam hesabınız henüz bizimle paylaşılmamış. 2. adımı kontrol edin.",
  no_page_access: "Facebook sayfanız henüz bizimle paylaşılmamış. 2. adımda sayfayı da seçin.",
  token: "Platformun Meta bağlantısında sorun var, lütfen bize haber verin.",
  rate_limit: "Meta şu an çok yoğun, birkaç dakika sonra tekrar deneyin.",
  error: "Meta'ya ulaşılamadı, lütfen tekrar deneyin.",
};

const inputClass = "w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-sm";

export default async function ReklamBaglanPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { tenant } = await params;
  const { error } = await searchParams;
  const salon = await getPanelSalon(tenant);
  const account = await getSalonMetaAccount(salon.id);
  const partnerId = process.env.NEXT_PUBLIC_META_PARTNER_BM_ID ?? "";
  // Gizlilik sayfası platform kökünde (salon alt alan adında değil)
  const root = process.env.NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN ?? "localhost:3000";
  const platformUrl = `${root.startsWith("localhost") ? "http" : "https"}://${root}`;

  return (
    <div className="max-w-2xl space-y-8">
      <Suspense fallback={null}>
        <ActionToast errorMessage={error ? (ERRORS[error] ?? ERRORS.error) : null} />
      </Suspense>

      <div className="space-y-2">
        <Link href="/panel/reklam" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Reklam
        </Link>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Reklam hesabını bağla</h1>
        <p className="text-muted-foreground">
          Reklam hesabınız ve kartınız sizde kalır; reklam ücreti doğrudan sizin kartınızdan Meta&apos;ya
          ödenir. Biz yalnız hesabınızı sizin adınıza yönetebilmek için erişim alırız ve hiçbir
          harcamayı onayınız olmadan yapmayız. Ayrıntılar:{" "}
          <a href={`${platformUrl}/gizlilik`} target="_blank" rel="noreferrer" className="text-primary underline-offset-4 hover:underline">
            Gizlilik ve KVKK
          </a>
          .
        </p>
      </div>

      <Step n={1} title="Reklam hesabınız bir işletme portföyünde mi?">
        <p>
          <a href="https://adsmanager.facebook.com" target="_blank" rel="noreferrer" className="font-medium text-primary underline-offset-4 hover:underline">
            Reklam Yöneticisi
          </a>
          &apos;ni açın ve sol üstteki hesap seçiciye tıklayın. Kullandığınız reklam hesabı
          <b> &quot;İşletme portföyleri&quot;</b> altında bir portföyün içindeyse bu adımı geçin.
        </p>
        <details className="rounded-md bg-muted p-3">
          <summary className="cursor-pointer font-medium text-foreground">
            Hesabım &quot;Diğer varlıklar&quot; altında (portföyde değil)
          </summary>
          <div className="mt-3 space-y-2">
            <p>Paylaşım yalnız portföydeki hesaplardan yapılabildiği için önce hesabı bir portföye taşımanız gerekir:</p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>
                <a href="https://business.facebook.com/settings" target="_blank" rel="noreferrer" className="text-primary underline-offset-4 hover:underline">
                  İşletme ayarları
                </a>
                &apos;nı açın. Portföyünüz yoksa &quot;İşletme portföyü oluştur&quot; ile salonunuz adına bir tane açın.
              </li>
              <li>Hesaplar → Reklam hesapları → Ekle → &quot;Reklam hesabı ekle&quot; seçeneğiyle mevcut hesabınızın numarasını girin.</li>
              <li>Facebook sayfanızı da Hesaplar → Sayfalar bölümünden aynı şekilde portföye ekleyin.</li>
            </ol>
            <p className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-amber-900">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              Bir reklam hesabı portföye taşındıktan sonra geri çıkarılamaz. Reklam geçmişiniz, ödeme
              yönteminiz ve yayındaki reklamlarınız olduğu gibi kalır.
            </p>
          </div>
        </details>
      </Step>

      <Step n={2} title="Hesabınızı ve sayfanızı bizimle paylaşın">
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            <a href="https://business.facebook.com/settings" target="_blank" rel="noreferrer" className="text-primary underline-offset-4 hover:underline">
              İşletme ayarları
            </a>{" "}
            → Kullanıcılar → <b>Partnerler</b> → &quot;Ekle&quot; → &quot;Partnere varlıklarınıza erişim izni verin&quot;.
          </li>
          <li>
            İşletme portföyü kimliği olarak şunu girin:{" "}
            <span className="select-all rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">{partnerId || "—"}</span>
          </li>
          <li>
            <b>Reklam hesapları</b> bölümünde reklam hesabınızı seçip &quot;Kampanyaları yönet&quot;
            yetkisini, <b>Sayfalar</b> bölümünde Facebook sayfanızı seçip reklam oluşturma yetkisini verin.
          </li>
        </ol>
      </Step>

      <Step n={3} title="Numaraları girin ve kontrol edin">
        <form action={connectMetaAccount.bind(null, tenant)} className="space-y-4">
          <label className="block space-y-1">
            <span className="font-medium text-foreground">Reklam hesabı numarası</span>
            <input
              name="ad_account_id"
              required
              inputMode="numeric"
              defaultValue={account?.ad_account_id.replace(/^act_/, "") ?? ""}
              placeholder="100000000000002"
              className={inputClass}
            />
            <span className="block text-xs">Reklam Yöneticisi&apos;nde sol üstteki hesap seçicide yazan numara.</span>
          </label>
          <label className="block space-y-1">
            <span className="font-medium text-foreground">Facebook sayfa kimliği</span>
            <input
              name="page_id"
              required
              inputMode="numeric"
              defaultValue={account?.page_id ?? ""}
              placeholder="104512345678901"
              className={inputClass}
            />
            <span className="block text-xs">
              Facebook sayfanız → Hakkında → Sayfa şeffaflığı bölümündeki &quot;Sayfa kimliği&quot;.
            </span>
          </label>
          <Button type="submit">Kontrol et</Button>
        </form>
      </Step>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border border-border p-5">
      <h2 className="flex items-center gap-3 font-heading text-lg font-medium">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-deep text-sm text-cream">{n}</span>
        {title}
      </h2>
      <div className="space-y-3 text-sm text-muted-foreground">{children}</div>
    </section>
  );
}
