"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { TemplateProps } from "@/lib/templates/types";
import { SiteLogo, WorkingHoursList } from "./shared";
import { VideoEmbed } from "./video-embed";
import { VideoScrollRow } from "./video-scroll-row";
import {
  BeforeAfterSlider,
  CountUp,
  CursorImage,
  HorizontalScroller,
  ParallaxImage,
  Reveal,
  SplitHeadline,
  useCursorFollower,
} from "./kit";
import { cormorant, jost } from "@/lib/templates/fonts";
import { WheelDialog } from "@/components/wheel/wheel-dialog";
import { useWheelDialog } from "@/components/wheel/use-wheel-dialog";

// Lüks & Prestijli — kemer çerçeveli görseller, italik serif, menü gibi
// hizmet listesi (fareyle üzerine gelince görsel imleci takip eder).
export default function LuxuryNoirTemplate({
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
  const display = `${cormorant.className} italic`;
  const heroVideos = content.hero.video_urls?.slice(0, 4) ?? [];
  const wheelDialog = useWheelDialog(salonId);
  const cursor = useCursorFollower();
  const [hoverImg, setHoverImg] = useState<string | null>(null);
  const testimonials = content.testimonials.items;
  const [quote, setQuote] = useState(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (testimonials.length < 2 || reduce) return;
    const t = setInterval(() => setQuote((q) => (q + 1) % testimonials.length), 6500);
    return () => clearInterval(t);
  }, [testimonials.length, reduce]);

  const label = "text-xs uppercase tracking-[0.35em] opacity-60";
  const galleryCount = content.gallery.image_urls.length;

  return (
    <div className={jost.className} style={{ backgroundColor: S, color: P }}>
      <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-4 px-6 py-6 sm:px-10">
        <SiteLogo logoUrl={logoUrl} salonName={salonName} className={`${display} text-3xl`} />
        <nav className="flex items-center gap-5 text-sm">
          {wheelPrizes.length > 0 && (
            <button type="button" onClick={() => wheelDialog.setOpen(true)} className="hidden underline-offset-4 hover:underline sm:inline">
              Çark
            </button>
          )}
          <a href="#iletisim" className="hidden underline-offset-4 hover:underline sm:inline">
            İletişim
          </a>
          {bookingEnabled ? (
            <Link href="/randevu" className="whitespace-nowrap rounded-full px-5 py-2" style={{ backgroundColor: P, color: S }}>
              Randevu Al
            </Link>
          ) : (
            <a href="#iletisim" className="rounded-full border px-5 py-2 sm:hidden" style={{ borderColor: P }}>
              İletişim
            </a>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-6 pb-16 pt-32 text-center">
        <span
          aria-hidden="true"
          className={`${display} pointer-events-none absolute -bottom-[0.2em] left-1/2 -translate-x-1/2 select-none text-[48vw] leading-none opacity-[0.05]`}
        >
          {salonName.charAt(0)}
        </span>
        <p className={label}>{salonName}</p>
        <h1 className={`${display} mt-6 max-w-5xl text-[clamp(3rem,9vw,8.5rem)] font-medium leading-[0.92]`}>
          <SplitHeadline text={content.hero.headline} />
        </h1>
        {content.hero.subheadline && (
          <Reveal delay={0.5} className="mt-6 max-w-md text-base opacity-75">
            {content.hero.subheadline}
          </Reveal>
        )}
        {content.hero.image_url && heroVideos.length === 0 ? (
          <Reveal delay={0.35} y={60} className="mt-12 w-[min(26rem,78vw)]">
            <ParallaxImage src={content.hero.image_url} className="aspect-[3/4] w-full rounded-t-[999px]" strength={10} />
          </Reveal>
        ) : null}
        {heroVideos.length > 0 && (
          <VideoScrollRow urls={heroVideos} className="mt-12 w-full max-w-3xl" itemClassName="w-full shrink-0 snap-center sm:w-[360px]" videoClassName="rounded-t-[200px]" />
        )}
        <a href="#hizmetler" className="mt-12 text-sm underline underline-offset-8">
          {content.hero.cta_label}
        </a>
      </section>

      {/* İstatistikler */}
      {content.stats.items.length > 0 && (
        <section className="mx-auto grid max-w-5xl grid-cols-2 border-y px-6 sm:grid-cols-4" style={{ borderColor: `${P}26` }}>
          {content.stats.items.map((s, i) => (
            <div key={`${s.value}-${s.label}`} className="px-4 py-10 text-center sm:border-l first:sm:border-l-0" style={{ borderColor: `${P}26` }}>
              <CountUp value={s.value} className={`${display} block text-5xl sm:text-6xl`} />
              <span className={`${label} mt-3 block`} style={{ transitionDelay: `${i * 50}ms` }}>
                {s.label}
              </span>
            </div>
          ))}
        </section>
      )}

      {/* Hakkımızda */}
      <section className="px-6 py-24 sm:px-10 sm:py-32">
        <div
          className={
            content.about.image_url || content.about.video_url
              ? "mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-[0.9fr_1.1fr] md:gap-20"
              : "mx-auto max-w-3xl text-center"
          }
        >
          {content.about.video_url ? (
            <Reveal>
              <VideoEmbed url={content.about.video_url} className="w-full overflow-hidden rounded-t-[200px]" />
            </Reveal>
          ) : content.about.image_url ? (
            <ParallaxImage src={content.about.image_url} className="aspect-[4/5] w-full rounded-t-[999px]" />
          ) : null}
          <Reveal>
            <p className={label}>{content.about.title}</p>
            <p className={`${display} mt-6 text-3xl leading-snug sm:text-4xl`}>{content.about.body}</p>
          </Reveal>
        </div>
      </section>

      {/* Hizmetler — menü */}
      {services.length > 0 && (
        <section id="hizmetler" className="px-6 py-24 sm:px-10 sm:py-32" style={{ backgroundColor: P, color: S }} onMouseMove={cursor.onMove}>
          <div className="mx-auto max-w-5xl">
            <p className={label}>Menü</p>
            <h2 className={`${display} mt-4 text-6xl sm:text-8xl`}>Hizmetlerimiz</h2>
            <ul className="mt-14">
              {services.map((s) => (
                <li
                  key={s.id}
                  onMouseEnter={() => setHoverImg(s.image_url)}
                  onMouseLeave={() => setHoverImg(null)}
                  className="group border-t py-7 last:border-b"
                  style={{ borderColor: `${S}33` }}
                >
                  <div className="flex items-baseline gap-4">
                    <h3 className={`${display} text-3xl transition-[padding] duration-500 group-hover:pl-4 sm:text-5xl`}>{s.name}</h3>
                    <span className="mb-2 hidden flex-1 border-b border-dotted opacity-30 sm:block" style={{ borderColor: S }} />
                    {s.price_text && <span className="ml-auto shrink-0 text-sm tracking-wide opacity-80 sm:ml-0">{s.price_text}</span>}
                  </div>
                  {s.description && <p className="mt-2 max-w-xl text-sm opacity-60">{s.description}</p>}
                </li>
              ))}
            </ul>
          </div>
          <CursorImage src={hoverImg} x={cursor.sx} y={cursor.sy} className="h-72 w-56 rounded-t-[999px]" />
        </section>
      )}

      {/* Ekip */}
      {content.team.items.length > 0 && (
        <section className="px-6 py-24 sm:px-10 sm:py-32">
          <div className="mx-auto max-w-6xl">
            <p className={`${label} text-center`}>{content.team.title}</p>
            <div className="mt-14 flex flex-wrap justify-center gap-10">
              {content.team.items.map((m, i) => (
                <Reveal key={m.name} delay={i * 0.08} className="w-56 text-center">
                  {m.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.image_url} alt="" className="aspect-[3/4] w-full rounded-t-[999px] object-cover" />
                  ) : (
                    <div className={`${display} flex aspect-[3/4] w-full items-center justify-center rounded-t-[999px] text-7xl`} style={{ backgroundColor: `${P}12` }}>
                      {m.name.charAt(0)}
                    </div>
                  )}
                  <p className={`${display} mt-5 text-2xl`}>{m.name}</p>
                  {m.role && <p className={`${label} mt-1`}>{m.role}</p>}
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Yorumlar */}
      {testimonials.length > 0 && (
        <section className="px-6 py-24 text-center sm:px-10 sm:py-32" style={{ backgroundColor: `${P}0d` }}>
          <p className={label}>{content.testimonials.title}</p>
          <div className="relative mx-auto mt-10 min-h-[14rem] max-w-4xl">
            <AnimatePresence mode="wait">
              <motion.blockquote
                key={quote}
                initial={reduce ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -20 }}
                transition={{ duration: 0.6 }}
              >
                <p className={`${display} text-3xl leading-snug sm:text-5xl`}>&ldquo;{testimonials[quote].quote}&rdquo;</p>
                <footer className={`${label} mt-8`}>
                  {testimonials[quote].name}
                  {testimonials[quote].rating ? ` · ${"★".repeat(testimonials[quote].rating!)}` : ""}
                </footer>
              </motion.blockquote>
            </AnimatePresence>
          </div>
          {testimonials.length > 1 && (
            <div className="mt-8 flex justify-center gap-2">
              {testimonials.map((t, i) => (
                <button
                  key={t.name + i}
                  type="button"
                  aria-label={`${i + 1}. yorum`}
                  onClick={() => setQuote(i)}
                  className="h-1.5 rounded-full transition-all"
                  style={{ width: i === quote ? 28 : 10, backgroundColor: P, opacity: i === quote ? 1 : 0.3 }}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Galeri */}
      {(galleryCount > 0 || (content.gallery.video_urls?.length ?? 0) > 0) && (
        <section className="py-24 sm:py-32">
          <p className={`${label} px-6 sm:px-10`}>{content.gallery.title}</p>
          {galleryCount > 0 && (
            <HorizontalScroller trackClassName="gap-6 px-6 sm:px-10" className="mt-8">
              {content.gallery.image_urls.map((url, i) => (
                <div key={url} className={`w-[72vw] shrink-0 snap-center sm:w-[38vw] lg:w-[28vw] ${i % 2 ? "lg:mt-24" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className={`aspect-[3/4] w-full object-cover ${i % 3 === 0 ? "rounded-t-[999px]" : ""}`} />
                </div>
              ))}
            </HorizontalScroller>
          )}
          {(content.gallery.video_urls?.length ?? 0) > 0 && (
            <VideoScrollRow urls={content.gallery.video_urls!} className="mx-auto mt-10 max-w-5xl px-6" />
          )}
        </section>
      )}

      {/* Öncesi / Sonrası */}
      {content.before_after.items.length > 0 && (
        <section className="px-6 py-24 sm:px-10 sm:py-32">
          <div className="mx-auto max-w-6xl">
            <p className={label}>{content.before_after.title}</p>
            <h2 className={`${display} mt-4 text-5xl sm:text-7xl`}>Dönüşümler</h2>
            <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              {content.before_after.items.map((b) => (
                <BeforeAfterSlider key={b.before_url + b.after_url} before={b.before_url} after={b.after_url} caption={b.caption} handleColor={S} className="[&_img]:rounded-t-[200px]" />
              ))}
            </div>
          </div>
        </section>
      )}

      <WheelDialog salonId={salonId} prizes={wheelPrizes} open={wheelDialog.open} onOpenChange={wheelDialog.setOpen} />

      {/* İletişim */}
      <footer id="iletisim" className="overflow-hidden px-6 pt-24 sm:px-10 sm:pt-32" style={{ backgroundColor: P, color: S }}>
        <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[1.3fr_1fr]">
          <div>
            <p className={label}>Bize ulaşın</p>
            {content.contact.phone ? (
              <a href={`tel:${content.contact.phone.replace(/\s/g, "")}`} className={`${display} mt-6 block text-5xl underline-offset-8 hover:underline sm:text-7xl`}>
                {content.contact.phone}
              </a>
            ) : null}
            {content.contact.address && <p className="mt-6 max-w-sm opacity-80">{content.contact.address}</p>}
            {bookingEnabled && (
              <Link href="/randevu" className="mt-10 inline-block rounded-full px-7 py-3" style={{ backgroundColor: S, color: P }}>
                Online randevu al
              </Link>
            )}
          </div>
          {content.contact.working_hours.length > 0 && (
            <div>
              <p className={label}>Çalışma saatleri</p>
              <WorkingHoursList hours={content.contact.working_hours} className="mt-6 space-y-3 text-lg [&_li]:border-b [&_li]:border-current/15 [&_li]:pb-3" />
            </div>
          )}
        </div>
        <p aria-hidden="true" className={`${display} mt-24 select-none whitespace-nowrap text-center text-[16vw] leading-[0.8] opacity-15`}>
          {salonName}
        </p>
      </footer>
    </div>
  );
}
