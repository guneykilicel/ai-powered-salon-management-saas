"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { KARTELA, KartelaFan } from "@/components/brand/kartela";

const LINES = ["Kuaförünüzün", "randevu defteri,", "kasası ve sitesi", "tek panelde."];

// Başlığın içine gömülü minik kartela — satırın bir parçası gibi okunur.
function InlineSwatch() {
  return (
    <span
      aria-hidden="true"
      className="ml-[0.18em] hidden h-[0.62em] sm:inline-flex w-[1.5em] overflow-hidden rounded-full align-[0.06em] ring-2 ring-cream"
    >
      {KARTELA.map((s) => (
        <span key={s.code} className="flex-1" style={{ background: s.color }} />
      ))}
    </span>
  );
}

export function Hero({ demoUrl }: { demoUrl: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const fanRotate = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -28]);
  const fanY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -160]);
  const titleY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 80]);

  return (
    <section ref={ref} className="relative flex min-h-[100svh] flex-col overflow-hidden">
      <header className="relative z-10 flex items-center justify-between gap-4 px-5 py-5 sm:px-10">
        <span className="font-heading text-xl font-semibold tracking-tight">Kuaför App</span>
        <nav className="flex items-center gap-2 text-sm sm:gap-6">
          <a href="#gun" className="hidden text-muted-foreground transition-colors hover:text-foreground sm:inline">
            Nasıl çalışır
          </a>
          <a href="#sablonlar" className="hidden text-muted-foreground transition-colors hover:text-foreground sm:inline">
            Şablonlar
          </a>
          <Link
            href="/kaydol?mode=giris"
            className="rounded-full border border-foreground/15 bg-card px-4 py-2 font-medium transition-colors hover:border-foreground/40"
          >
            Giriş yap
          </Link>
        </nav>
      </header>

      <motion.div
        aria-hidden="true"
        style={{ rotate: fanRotate, y: fanY }}
        className="pointer-events-none absolute -bottom-10 -right-40 hidden lg:block xl:-right-24"
      >
        <KartelaFan size="xl" />
      </motion.div>

      <motion.div style={{ y: titleY }} className="relative z-10 flex flex-1 flex-col justify-center px-5 pt-6 sm:px-10">
        <h1 className="font-heading text-[clamp(2.9rem,8.6vw,8.8rem)] font-semibold leading-[0.9] tracking-[-0.035em]">
          {LINES.map((line, i) => (
            <span key={line} className="block overflow-hidden pb-[0.06em]">
              <motion.span
                className="block"
                initial={reduce ? false : { y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.1 + i * 0.09 }}
              >
                {line}
                {i === 1 ? <InlineSwatch /> : null}
              </motion.span>
            </span>
          ))}
        </h1>
      </motion.div>

      <div className="relative z-10 space-y-8 px-5 pb-8 pt-10 sm:px-10">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="max-w-lg space-y-6"
        >
          <p className="text-lg text-muted-foreground">
            Müşteri siteden randevu alır, çalışan dükkândaki tabletten işlemi ve fiyatı
            girer, kasada ödeme kapanır. Ay sonunda gelir, gider ve kâr önünüzde olur.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/kaydol"
              className="group flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Salonunu oluştur
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <a
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-12 items-center gap-1.5 rounded-full px-5 font-medium transition-colors hover:bg-secondary"
            >
              Örnek salon sitesi <ArrowUpRight className="size-4" />
            </a>
          </div>
        </motion.div>
        <div className="flex items-center gap-6 font-mono text-xs uppercase tracking-widest text-muted-foreground lg:max-w-[50%]">
          <span className="hidden sm:inline">Site · Randevu · Tablet · Kasa · Rapor</span>
          <a href="#gun" className="flex items-center gap-1.5 text-foreground">
            Kaydır <ArrowDown className="size-3.5 motion-safe:animate-bounce" />
          </a>
        </div>
      </div>

      <div className="flex justify-center pb-6 lg:hidden">
        <KartelaFan size="sm" />
      </div>
    </section>
  );
}
