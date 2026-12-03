import { SectionTabs } from "@/components/panel/section-tabs";

const TABS = [
  { href: "/panel/gunluk", label: "Bugün" },
  { href: "/panel/gunluk/randevular", label: "Randevular" },
  { href: "/panel/gunluk/kasa", label: "Kasa" },
  { href: "/panel/gunluk/musteriler", label: "Müşteriler" },
];

export default function GunlukLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <SectionTabs tabs={TABS} />
      {children}
    </div>
  );
}
