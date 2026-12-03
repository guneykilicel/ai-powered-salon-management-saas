import { SectionTabs } from "@/components/panel/section-tabs";

const TABS = [
  { href: "/panel/randevu", label: "Ayarlar" },
  { href: "/panel/randevu/islemler", label: "İşlemler & Fiyatlar" },
  { href: "/panel/randevu/kapali-gunler", label: "Kapalı Günler" },
];

export default function RandevuLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <SectionTabs tabs={TABS} />
      {children}
    </div>
  );
}
