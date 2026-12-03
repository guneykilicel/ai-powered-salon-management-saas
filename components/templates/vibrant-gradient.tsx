"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import type { TemplateProps } from "@/lib/templates/types";
import { SiteLogo, WorkingHoursList } from "./shared";
import { VideoEmbed } from "./video-embed";
import { VideoScrollRow } from "./video-scroll-row";
import { BeforeAfterSlider, CountUp, Marquee, Reveal, SplitHeadline } from "./kit";
import { dmSans, unbounded } from "@/lib/templates/fonts";
import { WheelDialog } from "@/components/wheel/wheel-dialog";
import { useWheelDialog } from "@/components/wheel/use-wheel-dialog";

// Dönen dairesel yazı rozeti ("Randevu al • Randevu al •").
function SpinBadge({ text, color, bg, href }: { text: string; color: string; bg: string; href: string }) {
  const reduce = useReducedMotion();
  // Çevreye tam iki tekrar sığdırılır (textLength), uzunluğu ne olursa olsun.
  const label = `${text} • ${text} • `;
  const inner = (
    <span className="relative flex size-32 items-center justify-center rounded-full sm:size-40" style={{ backgroundColor: bg, color }}>
      <motion.svg
        viewBox="0 0 100 100"
        className="absolute inset-0 size-full"
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
        aria-hidden="true"
      >
        <defs>
          <path id="badge-circle" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
        </defs>
        <text fontSize="9" fontWeight="700" fill="currentColor">
          <textPath href="#badge-circle" textLength={236} lengthAdjust="spacingAndGlyphs">
            {label.toUpperCase()}
          </textPath>
        </text>
      </motion.svg>
      <span className="text-3xl" aria-hidden="true">
        ↗
      </span>
    </span>
  );
  return href.startsWith("/") ? (
    <Link href={href} aria-label={text}>
      {inner}
    </Link>
  ) : (
    <a href={href} aria-label={text}>
      {inner}
    </a>
  );
}

// Enerjik & Renkli — hareketli renk bulutları, geniş yuvarlak yazı, dönen
// rozet, çıkartma gibi eğik kartlar.
export default function VibrantGradientTemplate({
  salonId,
  salonName,
  logoUrl,
  content,
  theme,
  services,
  wheelPrizes,
  bookingEnabled,
}: TemplateProps) {
  const P = theme.primary_color;
  const S = theme.secondary_color;
  const display = unbounded.className;
  const heroVideos = content.hero.video_urls?.slice(0, 4) ?? [];
  const wheelDialog = useWheelDialog(salonId);
  const reduce = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const cardRotate = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-6, 4]);
  const cardY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, -120]);
  const tilts = [-3, 2, -1.5, 3, -2.5, 1.5];
  const badge = (
    <SpinBadge text={bookingEnabled ? "Randevu al" : content.hero.cta_label} href={bookingEnabled ? "/randevu" : "#hizmetler"} color="#fff" bg={P} />
  );

  return (
    <div className={`${dmSans.className} overflow-x-clip`} style={{ backgroundColor: `color-mix(in oklch, ${S} 28%, white)`, color: P }}>
      <header className="fixed inset-x-0 top-4 z-30 flex justify-center px-4">
        <nav className="flex items-center gap-1 rounded-full border border-white/60 bg-white/70 p-1.5 pl-5 shadow-lg backdrop-blur-md">
          <SiteLogo logoUrl={logoUrl} salonName={salonName} className={`${display} mr-3 text-sm font-bold`} />
          {wheelPrizes.length > 0 && (
            <button type="button" onClick={() => wheelDialog.setOpen(true)} className="rounded-full px-3 py-2 text-sm font-medium hover:bg-black/5">
              Çark
            </button>
          )}
          <a href="#iletisim" className="hidden rounded-full px-3 py-2 text-sm font-medium hover:bg-black/5 sm:block">
            İletişim
          </a>
          {bookingEnabled && (
            <Link href="/randevu" className="whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold text-white" style={{ backgroundColor: P }}>
              Randevu Al
            </Link>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section ref={heroRef} className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-5 pb-20 pt-32 text-center">
        <motion.div
          aria-hidden="true"
          className="absolute -left-[15%] top-[5%] size-[55vw] rounded-full opacity-50 blur-[90px]"
          // Ana renk koyu/nötr olabilir (ör. siyah) — bulut her zaman yumuşatılmış tonuyla.
          style={{ backgroundColor: `color-mix(in oklch, ${P} 55%, white)` }}
          animate={reduce ? undefined : { x: [0, 80, -40, 0], y: [0, 60, 20, 0], scale: [1, 1.15, 0.95, 1] }}
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          aria-hidden="true"
          className="absolute -right-[10%] bottom-0 size-[50vw] rounded-full opacity-80 blur-[90px]"
          style={{ backgroundColor: S }}
          animate={reduce ? undefined : { x: [0, -70, 30, 0], y: [0, -50, 10, 0], scale: [1, 0.9, 1.1, 1] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        />
        <h1 className={`${display} relative max-w-6xl text-[clamp(2.6rem,8vw,7.5rem)] font-black leading-[1.02] tracking-tight`}>
          <SplitHeadline text={content.hero.headline} />
        </h1>
        {content.hero.subheadline && (
          <Reveal delay={0.5} className="relative mt-6 max-w-lg text-lg font-medium opacity-80">
            {content.hero.subheadline}
          </Reveal>
        )}
        {content.hero.image_url && heroVideos.length === 0 ? (
          <motion.div style={{ rotate: cardRotate, y: cardY }} className="relative mt-12 w-[min(34rem,86vw)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={content.hero.image_url} alt="" className="aspect-[4/3] w-full rounded-[2.5rem] border-8 border-white object-cover shadow-2xl" />
            <div className="absolute -bottom-12 -right-6 sm:-bottom-14 sm:-right-16">{badge}</div>
          </motion.div>
        ) : null}
        {heroVideos.length > 0 && (
          <VideoScrollRow urls={heroVideos} className="relative mt-12 w-full max-w-4xl" itemClassName="w-full shrink-0 snap-center sm:w-[360px]" videoClassName="rounded-[2rem] overflow-hidden" />
        )}
        {!(content.hero.image_url && heroVideos.length === 0) && <div className="relative mt-10">{badge}</div>}
      </section>

      {/* Çıkartma şeridi */}
      {services.length > 0 && (
        <Marquee className="-rotate-2 py-6" duration={35}>
          {[...services, ...services].map((s, i) => (
            <span
              key={`${s.id}-${i}`}
              className={`${display} mx-3 whitespace-nowrap rounded-full px-7 py-4 text-2xl font-bold sm:text-4xl`}
              style={i % 2 ? { backgroundColor: S, color: P } : { backgroundColor: P, color: "#fff" }}
            >
              {s.name}
            </span>
          ))}
        </Marquee>
      )}

      {/* Hakkımızda */}
      <section className="px-5 py-24 sm:px-10 sm:py-32">
        <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2">
          <Reveal>
            <p className={`${display} text-sm font-bold uppercase tracking-widest opacity-60`}>{content.about.title}</p>
            <p className={`${display} mt-5 text-3xl font-bold leading-tight sm:text-5xl`}>{content.about.body}</p>
          </Reveal>
          {content.about.video_url ? (
            <VideoEmbed url={content.about.video_url} className="w-full overflow-hidden rounded-[2rem]" />
          ) : content.about.image_url ? (
            <Reveal delay={0.15}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={content.about.image_url} alt="" className="aspect-square w-full rotate-2 rounded-[3rem] object-cover shadow-xl transition-transform duration-500 hover:rotate-0" />
            </Reveal>
          ) : null}
        </div>
      </section>

      {/* Rakamlar */}
      {content.stats.items.length > 0 && (
        <section className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-5 sm:px-10 lg:grid-cols-4">
          {content.stats.items.map((s, i) => (
            <Reveal key={`${s.value}-${s.label}`} delay={i * 0.08}>
              <div
                className="flex aspect-square flex-col items-center justify-center rounded-[2.5rem] p-6 text-center"
                style={i % 2 ? { backgroundColor: S, color: P } : { backgroundColor: P, color: "#fff" }}
              >
                <CountUp value={s.value} className={`${display} text-4xl font-black sm:text-5xl`} />
                <span className="mt-2 text-sm font-medium opacity-80">{s.label}</span>
              </div>
            </Reveal>
          ))}
        </section>
      )}

      {/* Hizmetler */}
      {services.length > 0 && (
        <section id="hizmetler" className="px-5 py-24 sm:px-10 sm:py-32">
          <h2 className={`${display} text-center text-5xl font-black sm:text-7xl`}>Hizmetlerimiz</h2>
          <div className="mx-auto mt-14 grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s, i) => (
              <Reveal key={s.id} delay={(i % 3) * 0.08}>
                <article
                  className="group h-full rounded-[2rem] bg-white p-4 shadow-lg transition-transform duration-500 hover:-translate-y-2 hover:rotate-0"
                  style={{ rotate: `${tilts[i % tilts.length]}deg` }}
                >
                  {s.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.image_url} alt="" className="aspect-[4/3] w-full rounded-[1.5rem] object-cover" />
                  )}
                  <div className="p-3">
                    <div className="mt-2 flex items-start justify-between gap-3">
                      <h3 className={`${display} text-xl font-bold`}>{s.name}</h3>
                      {s.price_text && (
                        <span className="shrink-0 rounded-full px-3 py-1 text-xs font-bold" style={{ backgroundColor: S, color: P }}>
                          {s.price_text}
                        </span>
                      )}
                    </div>
                    {s.description && <p className="mt-2 text-sm opacity-75">{s.description}</p>}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Yorumlar — sohbet balonları */}
      {content.testimonials.items.length > 0 && (
        <section className="px-5 py-24 sm:px-10">
          <h2 className={`${display} text-center text-4xl font-black sm:text-6xl`}>{content.testimonials.title}</h2>
          <div className="mx-auto mt-12 max-w-3xl space-y-5">
            {content.testimonials.items.map((t, i) => (
              <Reveal key={t.name + i} delay={i * 0.1} className={`flex ${i % 2 ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-[2rem] px-6 py-5 shadow-md ${i % 2 ? "rounded-br-md" : "rounded-bl-md"}`}
                  style={i % 2 ? { backgroundColor: P, color: "#fff" } : { backgroundColor: "#fff" }}
                >
                  <p className="text-lg font-medium">{t.quote}</p>
                  <p className="mt-2 text-sm font-bold opacity-75">
                    {t.name}
                    {t.rating ? ` ${"★".repeat(t.rating)}` : ""}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Ekip */}
      {content.team.items.length > 0 && (
        <section className="px-5 py-24 sm:px-10">
          <h2 className={`${display} text-center text-4xl font-black sm:text-6xl`}>{content.team.title}</h2>
          <div className="mt-12 flex flex-wrap justify-center gap-10">
            {content.team.items.map((m, i) => (
              <Reveal key={m.name} delay={i * 0.08} className="text-center">
                <div className="mx-auto size-40 rounded-full p-1.5" style={{ background: `conic-gradient(${P}, ${S}, ${P})` }}>
                  {m.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.image_url} alt="" className="size-full rounded-full border-4 border-white object-cover" />
                  ) : (
                    <div className={`${display} flex size-full items-center justify-center rounded-full border-4 border-white bg-white text-5xl font-black`}>{m.name.charAt(0)}</div>
                  )}
                </div>
                <p className={`${display} mt-4 font-bold`}>{m.name}</p>
                {m.role && <p className="text-sm opacity-70">{m.role}</p>}
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Galeri — bento */}
      {(content.gallery.image_urls.length > 0 || (content.gallery.video_urls?.length ?? 0) > 0) && (
        <section className="px-5 py-24 sm:px-10">
          <h2 className={`${display} text-center text-4xl font-black sm:text-6xl`}>{content.gallery.title}</h2>
          <div className="mx-auto mt-12 grid max-w-6xl auto-rows-[180px] grid-cols-2 gap-4 sm:auto-rows-[220px] lg:grid-cols-4">
            {content.gallery.image_urls.map((url, i) => (
              <Reveal key={url} delay={(i % 4) * 0.06} className={i % 5 === 0 ? "col-span-2 row-span-2" : i % 5 === 3 ? "row-span-2" : ""}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="size-full rounded-[2rem] object-cover transition-transform duration-500 hover:scale-[1.03]" />
              </Reveal>
            ))}
          </div>
          {(content.gallery.video_urls?.length ?? 0) > 0 && <VideoScrollRow urls={content.gallery.video_urls!} className="mx-auto mt-8 max-w-6xl" videoClassName="rounded-[2rem] overflow-hidden" />}
        </section>
      )}

      {/* Öncesi / Sonrası */}
      {content.before_after.items.length > 0 && (
        <section className="px-5 py-24 sm:px-10">
          <h2 className={`${display} text-center text-4xl font-black sm:text-6xl`}>{content.before_after.title}</h2>
          <div className="mx-auto mt-12 grid max-w-6xl gap-8 sm:grid-cols-2">
            {content.before_after.items.map((b) => (
              <BeforeAfterSlider key={b.before_url + b.after_url} before={b.before_url} after={b.after_url} caption={b.caption} handleColor={S} className="overflow-hidden rounded-[2rem] [&>div]:rounded-[2rem]" />
            ))}
          </div>
        </section>
      )}

      <WheelDialog salonId={salonId} prizes={wheelPrizes} open={wheelDialog.open} onOpenChange={wheelDialog.setOpen} />

      {/* İletişim */}
      <footer id="iletisim" className="px-5 pb-10 pt-24 text-white sm:px-10" style={{ background: `linear-gradient(135deg, ${P}, color-mix(in oklch, ${P} 55%, ${S}))` }}>
        <div className="mx-auto max-w-6xl">
          <h2 className={`${display} text-[clamp(2.6rem,8vw,7rem)] font-black leading-none`}>Görüşmek üzere!</h2>
          <div className="mt-14 grid gap-10 md:grid-cols-3">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest opacity-70">Telefon</p>
              {content.contact.phone && (
                <a href={`tel:${content.contact.phone.replace(/\s/g, "")}`} className={`${display} mt-2 block text-2xl font-bold hover:underline`}>
                  {content.contact.phone}
                </a>
              )}
            </div>
            <div>
              <p className="text-sm font-bold uppercase tracking-widest opacity-70">Adres</p>
              <p className="mt-2 text-lg">{content.contact.address}</p>
            </div>
            <div>
              <p className="text-sm font-bold uppercase tracking-widest opacity-70">Saatler</p>
              <WorkingHoursList hours={content.contact.working_hours} className="mt-2 space-y-1" />
            </div>
          </div>
          <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-white/25 pt-6 text-sm">
            <span className={`${display} font-bold`}>{salonName}</span>
            {bookingEnabled && (
              <Link href="/randevu" className="rounded-full bg-white px-6 py-3 font-bold" style={{ color: P }}>
                Randevu al ↗
              </Link>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
