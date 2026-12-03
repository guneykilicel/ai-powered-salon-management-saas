"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { TEMPLATE_CATALOG } from "@/lib/templates/catalog";

// Geniş ekranda dikey kaydırma yatay galeriye dönüşür (bölüm sabitlenir,
// kartlar sola kayar). Dar ekranda ve hareket azaltmada yerel yatay kaydırma.
export function TemplateRail({ demoUrls }: { demoUrls: Record<string, string> }) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);

  useLayoutEffect(() => {
    const measure = () => {
      const track = trackRef.current;
      if (track) setDistance(Math.max(0, track.scrollWidth - window.innerWidth));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const cards = TEMPLATE_CATALOG.map((t) => (
    <a
      key={t.key}
      href={demoUrls[t.key]}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex w-[78vw] shrink-0 snap-start flex-col overflow-hidden rounded-3xl border border-border bg-card sm:w-[52vw] lg:w-[34vw]"
    >
      <span className="relative block aspect-[4/3] overflow-hidden">
        <span
          className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105"
          style={{ background: t.swatch }}
        />
        <span className="absolute bottom-4 left-4 rounded-full bg-card/90 px-3 py-1 font-mono text-xs">{t.designRef} tarzı</span>
      </span>
      <span className="flex flex-1 flex-col p-6">
        <span className="font-heading text-2xl font-semibold tracking-tight">{t.label}</span>
        <span className="mt-2 flex-1 text-muted-foreground">{t.description}</span>
        <span className="mt-5 flex items-center gap-1.5 font-medium text-deep">
          Canlı önizleme
          <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </span>
    </a>
  ));

  const intro = (
    <div className="flex w-[78vw] shrink-0 flex-col justify-end pr-6 sm:w-[40vw] lg:w-[30vw]">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Şablonlar</p>
      <h2 className="mt-3 font-heading text-[clamp(2.4rem,4.5vw,4.5rem)] font-semibold leading-[0.95] tracking-tight">
        Salonunuzun sitesi için 5 şablon
      </h2>
      <p className="mt-4 max-w-sm text-muted-foreground">
        Şablonu panelden seçersiniz; metinler, fotoğraflar ve renkler sizin.
      </p>
    </div>
  );

  if (reduce) {
    return (
      <section id="sablonlar" className="py-20">
        <div className="flex snap-x gap-5 overflow-x-auto px-5 pb-4 sm:px-10">
          {intro}
          {cards}
        </div>
      </section>
    );
  }

  return (
    <section id="sablonlar">
      <div ref={sectionRef} className="relative hidden lg:block" style={{ height: `calc(100vh + ${distance}px)` }}>
        <div className="sticky top-0 flex h-screen items-center overflow-hidden">
          <motion.div ref={trackRef} style={{ x }} className="flex gap-6 px-10">
            {intro}
            {cards}
          </motion.div>
        </div>
      </div>
      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 py-16 sm:px-10 lg:hidden">
        {intro}
        {cards}
      </div>
    </section>
  );
}
