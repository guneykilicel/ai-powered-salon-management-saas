"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { cn } from "@/lib/utils";

// Boya kartelası: her salondaki saç boyası renk yelpazesi — siyahtan platine
// doğal seviye dizisi. Kodlar boya markalarının seviye.ton sistemi: ilk rakam
// açıklık seviyesi (1 siyah … 10 en açık sarı), noktadan sonrası ton (.0
// doğal, .1 küllü). Renkler gerçek doğal saç tonları; her yapraktaki kodun
// yazı rengi kontrast ölçülerek seçildi (hepsi ≥ 4.5:1).
export const KARTELA = [
  { code: "1.0", name: "Siyah", color: "#141112", dark: true },
  { code: "3.0", name: "Koyu Kahve", color: "#2e211c", dark: true },
  { code: "4.0", name: "Kahve", color: "#3f2b21", dark: true },
  { code: "5.0", name: "Açık Kahve", color: "#5a3c2a", dark: true },
  { code: "6.0", name: "Koyu Kumral", color: "#6f4c32", dark: true },
  { code: "7.0", name: "Kumral", color: "#8e6a46", dark: true },
  { code: "8.0", name: "Açık Kumral", color: "#b8946b", dark: false },
  { code: "9.0", name: "Sarı", color: "#cdae80", dark: false },
  { code: "10.1", name: "Platin", color: "#e3d6bf", dark: false },
] as const;

// Panelin üst kenarındaki ince şerit — imzanın sessiz hali.
export function KartelaStripe({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("flex h-1 w-full", className)}>
      {KARTELA.map((s) => (
        <span key={s.code} className="flex-1" style={{ background: s.color }} />
      ))}
    </div>
  );
}

const SIZES = {
  sm: { w: 40, h: 180, spread: 108 },
  md: { w: 54, h: 250, spread: 108 },
  lg: { w: 66, h: 320, spread: 112 },
  xl: { w: 84, h: 420, spread: 116 },
} as const;

function Blade({
  swatch,
  angle,
  open,
  dims,
}: {
  swatch: (typeof KARTELA)[number];
  angle: number;
  open: MotionValue<number>;
  dims: { w: number; h: number };
}) {
  const rotate = useTransform(open, (v) => angle * v);
  return (
    <motion.div
      className="group absolute bottom-6 left-1/2"
      style={{
        width: dims.w,
        height: dims.h,
        marginLeft: -dims.w / 2,
        transformOrigin: `50% ${dims.h - dims.w / 2}px`,
        rotate,
      }}
    >
      <div
        className="flex h-full w-full flex-col items-center rounded-[14px] pt-3 shadow-[0_1px_0_rgba(255,255,255,0.18)_inset,0_10px_24px_-14px_rgba(20,8,24,0.55)] transition-transform duration-300 group-hover:-translate-y-3"
        style={{ background: swatch.color, color: swatch.dark ? "#fbf5ee" : "#1c3640" }}
      >
        <span className="font-mono text-xs font-medium tracking-tight" title={swatch.name}>
          {swatch.code}
        </span>
      </div>
    </motion.div>
  );
}

// Alttaki perçinden açılan yelpaze. `progress` verilmezse sayfa açılışında
// kapalıdan açığa yay ile açılır; verilirse (0 kapalı → 1 açık) dışarıdan,
// örn. kaydırmayla sürülür. Hareket azaltma tercihinde hep açık durur.
export function KartelaFan({
  size = "lg",
  progress,
  className,
}: {
  size?: keyof typeof SIZES;
  progress?: MotionValue<number>;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const dims = SIZES[size];
  const step = dims.spread / (KARTELA.length - 1);
  const intro = useMotionValue(reduce ? 1 : 0);

  useEffect(() => {
    if (progress || reduce) {
      intro.set(1);
      return;
    }
    const controls = animate(intro, 1, { type: "spring", stiffness: 60, damping: 14, delay: 0.35 });
    return () => controls.stop();
  }, [intro, progress, reduce]);

  const open = progress && !reduce ? progress : intro;

  return (
    <div
      aria-hidden="true"
      className={cn("relative mx-auto", className)}
      style={{ width: dims.h * 1.9, height: dims.h + 24 }}
    >
      {KARTELA.map((s, i) => (
        <Blade key={s.code} swatch={s} angle={-dims.spread / 2 + i * step} open={open} dims={dims} />
      ))}
      {/* Perçin */}
      <span
        className="absolute left-1/2 size-5 -translate-x-1/2 rounded-full border-2 border-white/70 bg-sage shadow"
        style={{ bottom: 24 + dims.w / 2 - 10 }}
      />
    </div>
  );
}
