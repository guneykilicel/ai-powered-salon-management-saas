import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Gizlilik ve KVKK Aydınlatma Metni — Kuaför App",
  description: "Kuaför App'in salon, müşteri, reklam ve yapay zeka verilerini nasıl işlediği.",
};

const UPDATED = "3 Aralık 2026";

// Platform kökünde yayınlanır (salon alt alan adlarında değil). İletişim
// adresi NEXT_PUBLIC_CONTACT_EMAIL ile verilir; yoksa panel yönlendirilir.
export default function GizlilikPage() {
  const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-12 text-[15px] leading-relaxed sm:px-6">
      <div className="space-y-2">
        <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
          ← Kuaför App
        </Link>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Gizlilik ve KVKK Aydınlatma Metni</h1>
        <p className="text-sm text-muted-foreground">Son güncelleme: {UPDATED}</p>
      </div>

      <Section title="1. Bu metin neyi kapsar">
        <p>
          Kuaför App, kuaför salonlarına web sitesi, randevu, kasa ve reklam yönetimi araçları sunan bir
          platformdur. Bu metin; platformu kullanan salon sahiplerinin, salonların müşterilerinin ve salonların
          bağladığı Facebook/Instagram reklam hesaplarının verilerinin 6698 sayılı Kişisel Verilerin Korunması
          Kanunu (KVKK) kapsamında nasıl işlendiğini açıklar.
        </p>
      </Section>

      <Section title="2. Hangi verileri işliyoruz">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <b>Salon hesabı:</b> salon sahibinin ve çalışanların adı, e-posta adresi, giriş bilgileri, salon
            bilgileri ve site içeriği.
          </li>
          <li>
            <b>Salon müşterileri:</b> salonun panele girdiği müşteri adı, telefon numarası, randevu ve ödeme
            kayıtları. Bu veriler için veri sorumlusu ilgili salondur; platform yalnız salon adına saklar ve işler.
          </li>
          <li>
            <b>Meta reklam verileri:</b> salonun bizimle paylaştığı reklam hesabının kampanya, reklam seti, reklam
            ve performans bilgileri (harcama, gösterim, erişim, gelen mesaj sayısı) ile bağlı Facebook sayfasının ve
            Instagram hesabının kimlik bilgileri.
          </li>
          <li>
            <b>Yapay zeka asistanı:</b> salon sahibinin asistana yazdığı mesajlar, asistanın cevapları ve önerdiği
            işlemlerin kayıtları.
          </li>
        </ul>
      </Section>

      <Section title="3. Verileri hangi amaçla kullanıyoruz">
        <ul className="list-disc space-y-1 pl-5">
          <li>Salon sitesini, randevu ve kasa işlemlerini çalıştırmak.</li>
          <li>
            Salonun reklam performansını göstermek, haftalık rapor hazırlamak ve salon sahibinin isteğiyle reklam
            önerileri sunmak.
          </li>
          <li>Hizmetin güvenliğini sağlamak ve kötüye kullanımı önlemek.</li>
        </ul>
        <p>Verileri satmıyor, reklam amacıyla üçüncü kişilerle paylaşmıyoruz.</p>
      </Section>

      <Section title="4. Reklam hesabınız ve onay ilkesi">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Reklam hesabınız ve kartınız sizde kalır; reklam ücreti doğrudan sizin ödeme yönteminizden Meta&apos;ya
            ödenir. Platform ödeme bilgilerinize erişmez.
          </li>
          <li>
            Reklam hesabınızda para harcatan ya da reklamı değiştiren hiçbir işlem, panelde sizin açık onayınız
            olmadan yapılmaz. Yeni kampanyalar duraklatılmış olarak oluşturulur.
          </li>
          <li>
            Erişimi istediğiniz an Meta İşletme Ayarları → Partnerler bölümünden paylaşımı kaldırarak
            sonlandırabilirsiniz.
          </li>
        </ul>
      </Section>

      <Section title="5. Verileri kimlerle paylaşıyoruz (yurt dışı aktarım dahil)">
        <p>Hizmeti çalıştırmak için aşağıdaki altyapı sağlayıcılarını kullanıyoruz:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li><b>Supabase</b> — veritabanı ve kimlik doğrulama.</li>
          <li><b>Vercel</b> — uygulamanın barındırılması ve görsellerin saklanması.</li>
          <li><b>Meta Platforms</b> — reklam hesabınızın verilerini okumak ve onayladığınız işlemleri uygulamak.</li>
          <li>
            <b>Anthropic</b> — yapay zeka asistanının cevaplarını üretmek. Asistana yazdıklarınız ve asistanın
            okuduğu reklam/salon özetleri bu amaçla Anthropic&apos;e iletilir.
          </li>
        </ul>
        <p>
          Bu sağlayıcıların sunucuları yurt dışında bulunabilir; verileriniz KVKK&apos;nın 9. maddesi kapsamında
          yurt dışına aktarılabilir. Platformu kullanarak bu aktarıma açık rıza vermiş olursunuz.
        </p>
      </Section>

      <Section title="6. Ne kadar süre saklıyoruz">
        <ul className="list-disc space-y-1 pl-5">
          <li>Salon ve müşteri verileri: salon hesabı açık olduğu sürece.</li>
          <li>Yapay zeka sohbetleri ve işlem kayıtları: salon hesabı açık olduğu sürece.</li>
          <li>
            Meta reklam bağlantısı: bağlantı kaldırıldığında platformdaki bağlantı kaydı silinir; reklam
            istatistikleri platformda saklanmaz, her seferinde Meta&apos;dan okunur.
          </li>
        </ul>
        <p>Salon hesabı kapatıldığında ilgili veriler silinir.</p>
      </Section>

      <Section title="7. Haklarınız">
        <p>
          KVKK&apos;nın 11. maddesi uyarınca verilerinizin işlenip işlenmediğini öğrenme, bilgi isteme, düzeltilmesini
          ya da silinmesini isteme, aktarıldığı üçüncü kişileri öğrenme ve itiraz etme haklarına sahipsiniz. Meta
          verilerinizin silinmesi dahil her talebinizi aşağıdaki iletişim kanalından iletebilirsiniz.
        </p>
      </Section>

      <Section title="8. İletişim">
        <p>
          {contact ? (
            <>
              Talepleriniz için: <a href={`mailto:${contact}`} className="font-medium text-primary underline-offset-4 hover:underline">{contact}</a>
            </>
          ) : (
            <>Talepleriniz için salon panelinizden platform yöneticisine ulaşabilirsiniz.</>
          )}
        </p>
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-heading text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}
