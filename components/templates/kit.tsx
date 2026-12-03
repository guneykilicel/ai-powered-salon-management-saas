"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { cn } from "@/lib/utils";

// Şablonların ortak hareket kiti. Hepsi `prefers-reduced-motion`'a saygılı:
// tercih açıksa içerik doğrudan son hâliyle görünür.

const EASE = [0.22, 1, 0.36, 1] as const;

// Görünür olunca yukarı kayarak beliren blok.
export function Reveal({
  children,
  className,
  delay = 0,
  y = 28,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.8, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

// Başlığı kelimelere bölüp her kelimeyi maskenin altından kaydırarak açar.
// Salon sahibinin yazdığı serbest metinle çalışır (satır kırılımı tarayıcıda).
export function SplitHeadline({
  text,
  className,
  wordClassName,
  delay = 0.1,
  stagger = 0.06,
  inView = false,
}: {
  text: string;
  className?: string;
  wordClassName?: string;
  delay?: number;
  stagger?: number;
  inView?: boolean;
}) {
  const reduce = useReducedMotion();
  const words = text.split(/\s+/).filter(Boolean);
  const animateProps = { y: "0%" };
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      {words.map((w, i) => (
        <span key={`${w}-${i}`} aria-hidden="true">
          <span className="-mt-[0.22em] inline-block overflow-hidden pb-[0.08em] pt-[0.22em] align-bottom">
            <motion.span
              className={cn("inline-block", wordClassName)}
              initial={reduce ? false : { y: "110%" }}
              {...(inView
                ? { whileInView: animateProps, viewport: { once: true, margin: "-40px" } }
                : { animate: animateProps })}
              transition={{ duration: 0.9, ease: EASE, delay: delay + i * stagger }}
            >
              {w}
            </motion.span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}

// Sonsuz kayan şerit; içerik iki kez basılır (globals.css → @keyframes marquee).
export function Marquee({
  children,
  className,
  duration = 40,
  reverse = false,
}: {
  children: ReactNode;
  className?: string;
  duration?: number;
  reverse?: boolean;
}) {
  return (
    <div className={cn("overflow-hidden", className)}>
      <div
        className="flex w-max motion-safe:animate-[marquee_var(--d)_linear_infinite]"
        style={{ "--d": `${duration}s`, animationDirection: reverse ? "reverse" : "normal" } as CSSProperties}
      >
        <div className="flex shrink-0 items-center">{children}</div>
        <div aria-hidden="true" className="flex shrink-0 items-center">
          {children}
        </div>
      </div>
    </div>
  );
}

// Kaydırdıkça kabının içinde dikeyde kayan görsel (kap overflow-hidden).
export function ParallaxImage({
  src,
  alt = "",
  className,
  imgClassName,
  strength = 12,
}: {
  src: string;
  alt?: string;
  className?: string;
  imgClassName?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : [`-${strength}%`, `${strength}%`]);
  return (
    <div ref={ref} className={cn("relative overflow-hidden", className)}>
      <motion.img
        src={src}
        alt={alt}
        style={{ y, scale: reduce ? 1 : 1 + strength / 50 }}
        className={cn("absolute inset-0 h-full w-full object-cover", imgClassName)}
      />
    </div>
  );
}

// Görünür olunca perde gibi (clip-path) açılan görsel.
export function ClipReveal({
  src,
  alt = "",
  className,
  from = "bottom",
}: {
  src: string;
  alt?: string;
  className?: string;
  from?: "bottom" | "left" | "top";
}) {
  const reduce = useReducedMotion();
  const hidden = { bottom: "inset(100% 0 0 0)", left: "inset(0 100% 0 0)", top: "inset(0 0 100% 0)" }[from];
  return (
    <motion.div
      className={cn("overflow-hidden", className)}
      initial={reduce ? false : { clipPath: hidden }}
      whileInView={{ clipPath: "inset(0 0 0 0)" }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 1.1, ease: EASE }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className="h-full w-full object-cover" />
    </motion.div>
  );
}

// Dikey kaydırmayı yatay harekete çeviren sabit bölüm (geniş ekran). Dar
// ekranda ve hareket azaltmada yerel yatay kaydırma.
export function HorizontalScroller({
  children,
  className,
  trackClassName,
}: {
  children: ReactNode;
  className?: string;
  trackClassName?: string;
}) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const [wide, setWide] = useState(false);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);

  useLayoutEffect(() => {
    const measure = () => {
      setWide(window.innerWidth >= 1024);
      const track = trackRef.current;
      if (track) setDistance(Math.max(0, track.scrollWidth - window.innerWidth));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Dar ekranda da aynı ref bağlı kalmalı; useScroll bağlanmamış hedefle hata verir.
  if (reduce || !wide || distance === 0) {
    return (
      <div ref={sectionRef} className={className}>
        <div ref={trackRef} className={cn("flex snap-x snap-mandatory overflow-x-auto", trackClassName)}>
          {children}
        </div>
      </div>
    );
  }

  return (
    <div ref={sectionRef} className={cn("relative", className)} style={{ height: `calc(100vh + ${distance}px)` }}>
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <motion.div ref={trackRef} style={{ x }} className={cn("flex", trackClassName)}>
          {children}
        </motion.div>
      </div>
    </div>
  );
}

// Sürüklenebilir öncesi/sonrası karşılaştırma. Klavye ile de kullanılır
// (range input), dokunmatikte parmakla sürüklenir.
export function BeforeAfterSlider({
  before,
  after,
  caption,
  className,
  handleColor = "#ffffff",
}: {
  before: string;
  after: string;
  caption?: string;
  className?: string;
  handleColor?: string;
}) {
  const [pos, setPos] = useState(50);
  return (
    <figure className={className}>
      <div className="relative aspect-[4/5] w-full select-none overflow-hidden">
        {/* eslint-disable @next/next/no-img-element */}
        <img src={after} alt="Sonra" className="absolute inset-0 h-full w-full object-cover" />
        <img
          src={before}
          alt="Önce"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        />
        {/* eslint-enable @next/next/no-img-element */}
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white">
          Önce
        </span>
        <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white">
          Sonra
        </span>
        <span
          className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2"
          style={{ left: `${pos}%`, background: handleColor }}
        >
          <span
            className="absolute left-1/2 top-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-sm font-bold shadow-lg"
            style={{ background: handleColor, color: "#111" }}
          >
            ⇆
          </span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Öncesi / sonrası karşılaştırma"
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
      {caption ? <figcaption className="mt-3 text-sm opacity-75">{caption}</figcaption> : null}
    </figure>
  );
}

// "1200+", "%98", "15 yıl" gibi değerlerdeki sayıyı görünür olunca sayarak
// artırır; sayı içermiyorsa metni olduğu gibi gösterir.
export function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const match = /^(\D*)(\d[\d.,]*)(.*)$/.exec(value);
  const target = match ? Number(match[2].replace(/[.,]/g, "")) : 0;
  const mv = useMotionValue(0);
  const [display, setDisplay] = useState(match && !reduce ? `${match[1]}0${match[3]}` : value);

  useEffect(() => {
    if (!match || reduce || !inView) return;
    const controls = animate(mv, target, {
      duration: 1.6,
      ease: EASE,
      onUpdate: (v) => setDisplay(`${match[1]}${Math.round(v).toLocaleString("tr-TR")}${match[3]}`),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce, target]);

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
}

// İmleci yumuşakça takip eden görsel önizleme (hizmet listelerinde). Sadece
// ince işaretçili cihazlarda (fare) görünür.
export function useCursorFollower() {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 300, damping: 30 });
  const sy = useSpring(y, { stiffness: 300, damping: 30 });
  const onMove = (e: React.MouseEvent) => {
    x.set(e.clientX);
    y.set(e.clientY);
  };
  return { sx, sy, onMove };
}

export function CursorImage({
  src,
  x,
  y,
  className,
}: {
  src: string | null;
  x: MotionValue<number>;
  y: MotionValue<number>;
  className?: string;
}) {
  return (
    <motion.div
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed left-0 top-0 z-40 hidden -translate-x-1/2 -translate-y-1/2 overflow-hidden [@media(pointer:fine)]:block",
        className,
      )}
      style={{ x, y }}
      animate={{ opacity: src ? 1 : 0, scale: src ? 1 : 0.85 }}
      transition={{ duration: 0.25 }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : null}
    </motion.div>
  );
}

// Kaydırdıkça kelime kelime koyulaşan paragraf (soluk → tam renk).
export function ScrollLitText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => (
        <LitWord key={`${w}-${i}`} word={w} progress={scrollYProgress} start={i / words.length} end={(i + 1) / words.length} reduce={!!reduce} />
      ))}
    </p>
  );
}

function LitWord({
  word,
  progress,
  start,
  end,
  reduce,
}: {
  word: string;
  progress: MotionValue<number>;
  start: number;
  end: number;
  reduce: boolean;
}) {
  const opacity = useTransform(progress, [start, end], reduce ? [1, 1] : [0.18, 1]);
  return (
    <motion.span style={{ opacity }} className="inline">
      {word}{" "}
    </motion.span>
  );
}

// Tüm genişliğe yayılan dev yazının (ör. alttaki salon adı) taşmaması için
// yazı boyutunu karakter sayısına göre vw cinsinden hesaplar.
export function fitWidthFont(text: string, maxVw: number, factor: number): string {
  return `${Math.min(maxVw, factor / Math.max(text.length, 1)).toFixed(2)}vw`;
}
