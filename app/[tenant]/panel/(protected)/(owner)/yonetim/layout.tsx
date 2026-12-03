import { SectionTabs } from "@/components/panel/section-tabs";

const TABS = [
  { href: "/panel/yonetim", label: "Özet" },
  { href: "/panel/yonetim/raporlar", label: "Raporlar" },
  { href: "/panel/yonetim/giderler", label: "Giderler" },
  { href: "/panel/yonetim/calisanlar", label: "Çalışanlar" },
  { href: "/panel/yonetim/guvenlik", label: "Güvenlik & Tablet" },
];

export default function YonetimLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <SectionTabs tabs={TABS} />
      {children}
    </div>
  );
}
