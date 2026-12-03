"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { cn } from "@/lib/utils";

// Bir salon gününün gerçek akışı — sıra ve saat bilgi taşıyor. Her adımın
// yanında, panelde gerçekten karşılığı olan ekranın küçük bir önizlemesi.
const STEPS = [
  {
    time: "09:12",
    where: "Sitede",
    title: "Müşteri kendi randevusunu alır",
    text: "Ayşe salı 14:00'e kesim ve fön seçer. Boş saatleri site kendisi gösterir; aynı saate iki randevu yazılmaz.",
    Preview: BookingPreview,
  },
  {
    time: "14:05",
    where: "Dükkândaki tablette",
    title: "Çalışan yaptığı işlemi girer",
    text: "Elif, Ayşe'nin adına dokunur. Kesimi sistem fiyatından tek dokunuşla, fönü kendi yazdığı fiyatla ekler.",
    Preview: TicketPreview,
  },
  {
    time: "15:10",
    where: "Kasada",
    title: "Ödeme alınır, adisyon kapanır",
    text: "₺700 yerine ₺650 alınır; ₺200 nakit, ₺450 kart. İndirim kimin yaptığıyla birlikte kayda geçer.",
    Preview: TillPreview,
  },
  {
    time: "31.10",
    where: "Ay sonu, yönetimde",
    title: "Gelir, gider ve kâr hazırdır",
    text: "Günlük gelir grafiği, sistem–çalışan–kasa fiyatına göre indirimler, kira ve maaşlardan sonra kalan.",
    Preview: ReportPreview,
  },
];

const card = "w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-[0_30px_60px_-30px_rgba(28,54,64,0.35)]";

function BookingPreview() {
  return (
    <div className={card}>
      <p className="font-heading text-lg font-semibold">Online Randevu</p>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        {["Kesim", "Fön"].map((s) => (
          <span key={s} className="rounded-lg border border-deep bg-secondary px-3 py-1.5 font-medium">{s} ✓</span>
        ))}
        <span className="rounded-lg border border-border px-3 py-1.5 text-muted-foreground">Boya</span>
      </div>
      <div className="mt-4 flex gap-2 text-center text-xs">
        {["PZT 5", "SAL 6", "ÇAR 7", "PER 8"].map((d, i) => (
          <span key={d} className={cn("flex-1 rounded-lg border px-2 py-2", i === 1 ? "border-deep bg-secondary font-semibold" : "border-border text-muted-foreground")}>
            {d}
          </span>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2 font-mono text-sm">
        {["10:00", "11:30", "13:00", "14:00", "14:30", "16:00", "17:30", "18:00"].map((t) => (
          <span key={t} className={cn("rounded-lg border py-2 text-center", t === "14:00" ? "border-flame bg-flame text-white" : "border-border")}>
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

function TicketPreview() {
  return (
    <div className={card}>
      <p className="font-heading text-2xl font-semibold">Ayşe Yılmaz</p>
      <p className="text-sm text-muted-foreground">Geliş 14:02</p>
      <ul className="mt-5 divide-y divide-border">
        {[
          ["Kesim", "Elif · sistem ₺450", "₺450"],
          ["Fön", "Elif", "₺250"],
        ].map(([s, who, price]) => (
          <li key={s} className="flex items-center gap-3 py-3">
            <span className="h-9 w-1.5 rounded-full bg-sage" />
            <span className="flex-1">
              <span className="block font-medium">{s}</span>
              <span className="text-xs text-muted-foreground">{who}</span>
            </span>
            <span className="font-mono">{price}</span>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex justify-between border-t border-border pt-3 font-semibold">
        <span>Toplam</span>
        <span className="font-mono">₺700</span>
      </div>
    </div>
  );
}

function TillPreview() {
  return (
    <div className={card}>
      <p className="text-sm text-muted-foreground">Alınan tutar</p>
      <p className="mt-1 rounded-xl border border-border px-4 py-3 font-mono text-4xl font-semibold">650</p>
      <p className="mt-2 text-sm font-medium text-chestnut">Kasa indirimi: ₺50</p>
      <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
        <span className="rounded-xl border border-deep bg-secondary px-3 py-3">Nakit <b className="float-right font-mono">₺200</b></span>
        <span className="rounded-xl border border-deep bg-secondary px-3 py-3">Kart <b className="float-right font-mono">₺450</b></span>
      </div>
      <p className="mt-4 rounded-xl bg-deep py-3.5 text-center font-semibold text-cream">İşlem tamamlandı</p>
    </div>
  );
}

function ReportPreview() {
  const bars = [32, 58, 44, 71, 0, 52, 66, 38, 80, 61, 47, 0, 55, 69, 42];
  return (
    <div className={card}>
      <p className="font-heading text-lg font-semibold">Ekim</p>
      <div className="mt-4 flex h-28 items-end gap-1">
        {bars.map((h, i) => (
          <span key={i} className="flex-1 rounded-t-[3px] bg-flame" style={{ height: `${h}%`, opacity: h ? 1 : 0 }} />
        ))}
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-3 text-sm">
        {[
          ["Gelir", "₺84.250"],
          ["Gider", "₺61.000"],
          ["Kâr", "₺23.250"],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-mono text-base font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function DayStory() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setActive(Math.min(STEPS.length - 1, Math.floor(v * STEPS.length)));
  });

  const step = STEPS[active];

  return (
    <section id="gun" className="bg-card">
      {/* Geniş ekran: kaydırdıkça sabit sahnede adımlar değişir */}
      <div ref={ref} className="relative hidden lg:block" style={{ height: `${STEPS.length * 85}vh` }}>
        <div className="sticky top-0 flex h-screen items-center">
          <div className="mx-auto grid w-full max-w-7xl grid-cols-[1.1fr_1fr] items-center gap-16 px-10">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Bir salon günü</p>
              <div className="relative mt-4 h-[clamp(6rem,13vw,12rem)] overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.p
                    key={step.time}
                    initial={reduce ? false : { y: "100%" }}
                    animate={{ y: 0 }}
                    exit={reduce ? undefined : { y: "-100%" }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 font-mono text-[clamp(5rem,12vw,11rem)] font-medium leading-none tracking-tighter text-deep"
                  >
                    {step.time}
                  </motion.p>
                </AnimatePresence>
              </div>
              <p className="mt-6 text-sm font-medium text-chestnut">{step.where}</p>
              <h3 className="mt-2 max-w-md font-heading text-4xl font-semibold leading-tight tracking-tight">{step.title}</h3>
              <p className="mt-4 max-w-md text-lg text-muted-foreground">{step.text}</p>
              <div className="mt-10 flex gap-2">
                {STEPS.map((s, i) => (
                  <span
                    key={s.time}
                    className={cn("h-1 rounded-full transition-all duration-500", i === active ? "w-12 bg-flame" : "w-6 bg-border")}
                  />
                ))}
              </div>
            </div>
            <div className="flex justify-center">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step.time}
                  initial={reduce ? false : { opacity: 0, y: 40, rotate: 2 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  exit={reduce ? undefined : { opacity: 0, y: -40, rotate: -2 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="flex w-full justify-center"
                >
                  <step.Preview />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Dar ekran: düz akış */}
      <div className="space-y-16 px-5 py-16 sm:px-10 lg:hidden">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Bir salon günü</p>
        {STEPS.map((s) => (
          <div key={s.time} className="space-y-4">
            <p className="font-mono text-6xl font-medium tracking-tighter text-deep">{s.time}</p>
            <p className="text-sm font-medium text-chestnut">{s.where}</p>
            <h3 className="font-heading text-3xl font-semibold leading-tight tracking-tight">{s.title}</h3>
            <p className="text-muted-foreground">{s.text}</p>
            <s.Preview />
          </div>
        ))}
      </div>
    </section>
  );
}
