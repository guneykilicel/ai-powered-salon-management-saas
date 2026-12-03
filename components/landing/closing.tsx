import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { KartelaStripe } from "@/components/brand/kartela";

export function Closing() {
  return (
    <footer className="overflow-hidden bg-deep text-cream">
      <KartelaStripe />
      <div className="px-5 pb-6 pt-20 sm:px-10 sm:pt-28">
        <p className="font-mono text-xs uppercase tracking-widest text-sage">Kredi kartı gerekmez</p>
        <Link
          href="/kaydol"
          className="group mt-4 inline-flex items-center gap-[0.25em] font-heading text-[clamp(3rem,10vw,10rem)] font-semibold leading-[0.9] tracking-[-0.035em]"
        >
          <span className="relative">
            Salonunu oluştur
            <span className="absolute -bottom-[0.06em] left-0 h-[0.06em] w-full origin-left scale-x-0 bg-flame transition-transform duration-500 ease-out group-hover:scale-x-100" />
          </span>
          <ArrowRight className="size-[0.7em] shrink-0 transition-transform duration-500 group-hover:translate-x-[0.15em]" />
        </Link>
        <p className="mt-8 max-w-md text-sage">
          Sorunuz varsa{" "}
          <a href="mailto:guney@triggerrobot.com?subject=Salon%20Ba%C5%9Fvurusu" className="text-cream underline underline-offset-4 hover:text-white">
            e-posta atın
          </a>
          ; salonunuzu birlikte kuralım.
        </p>

        <div className="mt-24 flex flex-wrap items-end justify-between gap-4 border-t border-cream/15 pt-6 text-sm text-sage">
          <span>© {new Date().getFullYear()} Kuaför App</span>
          <div className="flex gap-6">
            <Link href="/kaydol?mode=giris" className="hover:text-cream">
              Giriş yap
            </Link>
            <Link href="/gizlilik" className="hover:text-cream">
              Gizlilik ve KVKK
            </Link>
            <Link href="/admin/giris" className="hover:text-cream">
              Platform yönetimi
            </Link>
          </div>
        </div>
        <p
          aria-hidden="true"
          className="mt-6 select-none whitespace-nowrap font-heading text-[19vw] font-semibold leading-[0.75] tracking-[-0.05em] text-cream/[0.07]"
        >
          Kuaför App
        </p>
      </div>
    </footer>
  );
}
