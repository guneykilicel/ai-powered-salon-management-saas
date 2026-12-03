import Link from "next/link";

const SECTIONS = [
  {
    href: "/panel/icerik",
    label: "İçerik",
    description: "Şablonunuzu seçin, metinleri ve marka renklerinizi düzenleyin.",
  },
  {
    href: "/panel/hizmetler",
    label: "Vitrin Hizmetleri",
    description: "Sitenizde gösterilen hizmetler ve fiyat metinleri.",
  },
  {
    href: "/panel/cark",
    label: "Çark",
    description: "Kazanılan ödülleri görün, kullanıldı olarak işaretleyin.",
  },
  {
    href: "/panel/domain",
    label: "Domain",
    description: "Kendi alan adınızı bağlayın veya durumunu kontrol edin.",
  },
];

export default function SitePage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Site</h1>
        <p className="mt-1 text-muted-foreground">
          Müşterilerinizin gördüğü web sitesini buradan yönetin.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {SECTIONS.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="group rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40"
          >
            <p className="font-heading text-lg font-medium">{s.label}</p>
            <p className="mt-1 text-sm text-muted-foreground">{s.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
