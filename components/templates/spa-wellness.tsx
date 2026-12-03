"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import type { TemplateProps } from "@/lib/templates/types";
import { SiteLogo, WorkingHoursList } from "./shared";
import { VideoEmbed } from "./video-embed";
import { VideoScrollRow } from "./video-scroll-row";
import { BeforeAfterSlider, CountUp, ParallaxImage, Reveal, SplitHeadline } from "./kit";
import { fraunces } from "@/lib/templates/fonts";
import { WheelDialog } from "@/components/wheel/wheel-dialog";
import { useWheelDialog } from "@/components/wheel/use-wheel-dialog";

// Galeri: üç sütun kaydırırken farklı hızlarda akar (katmanlı paralaks).
function DriftColumns({ urls }: { urls: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y0 = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [60, -60]);
  const y1 = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-40, 120]);
  const y2 = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [100, -100]);
  const ys = [y0, y1, y2];
  const columns = [0, 1, 2].map((c) => urls.filter((_, i) => i % 3 === c));
  return (
    <div ref={ref} className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6">
      {columns.map((col, c) => (
        <motion.div key={c} style={{ y: ys[c] }} className={`space-y-4 sm:space-y-6 ${c === 2 ? "hidden sm:block" : ""}`}>
          {col.map((url, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={url} src={url} alt="" className={`w-full rounded-[2rem] object-cover ${(i + c) % 2 ? "aspect-[3/4]" : "aspect-square"}`} />
          ))}
        </motion.div>
      ))}
    </div>
  );
}

// Spa & Wellness — ferah, yumuşak serif, süzülen bulanık daireler, hap
// biçimli görseller, yavaş ve sakin hareket.
export default function SpaWellnessTemplate({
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
  const display = fraunces.className;
  const soft = { fontVariationSettings: '"SOFT" 100, "opsz" 72' } as const;
  const heroVideos = content.hero.video_urls?.slice(0, 4) ?? [];
  const wheelDialog = useWheelDialog(salonId);
  const reduce = useReducedMotion();
  const tint = `color-mix(in oklch, ${S} 70%, white)`;
  const label = "text-xs font-semibold uppercase tracking-[0.25em] opacity-60";

  const floaty = (duration: number, x: number, y: number) =>
    reduce ? {} : { animate: { x: [0, x, 0], y: [0, y, 0] }, transition: { duration, repeat: Infinity, ease: "easeInOut" as const } };

  return (
    <div className="font-body" style={{ backgroundColor: tint, color: P }}>
      <header className="flex items-center justify-between gap-4 px-5 py-6 sm:px-10">
        <SiteLogo logoUrl={logoUrl} salonName={salonName} className={`${display} text-2xl`} />
        <nav className="flex items-center gap-2 text-sm">
          {wheelPrizes.length > 0 && (
            <button type="button" onClick={() => wheelDialog.setOpen(true)} className="rounded-full px-4 py-2 hover:bg-white/60">
              Çark
            </button>
          )}
          <a href="#iletisim" className="hidden rounded-full px-4 py-2 hover:bg-white/60 sm:inline">
            İletişim
          </a>
          {bookingEnabled && (
            <Link href="/randevu" className="whitespace-nowrap rounded-full px-5 py-2.5 font-semibold" style={{ backgroundColor: P, color: tint }}>
              Randevu Al
            </Link>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden px-5 pb-24 pt-10 sm:px-10">
        <motion.div aria-hidden="true" {...floaty(14, 40, 30)} className="absolute left-[8%] top-[18%] size-72 rounded-full bg-white/70 blur-3xl" />
        <motion.div aria-hidden="true" {...floaty(18, -50, 40)} className="absolute bottom-0 right-[20%] size-96 rounded-full blur-3xl" style={{ backgroundColor: `color-mix(in oklch, ${S} 60%, ${P} 12%)` }} />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h1 className={`${display} text-[clamp(2.8rem,6.5vw,6rem)] font-light leading-[1.02] tracking-tight`} style={soft}>
              <SplitHeadline text={content.hero.headline} stagger={0.09} />
            </h1>
            {content.hero.subheadline && (
              <Reveal delay={0.6} className="mt-6 max-w-md text-lg opacity-75">
                {content.hero.subheadline}
              </Reveal>
            )}
            <Reveal delay={0.75} className="mt-10 flex flex-wrap items-center gap-4">
              <a href="#hizmetler" className="rounded-full px-7 py-3.5 font-semibold" style={{ backgroundColor: P, color: tint }}>
                {content.hero.cta_label}
              </a>
              <span className="flex items-center gap-3 text-sm opacity-70">
                <motion.span
                  aria-hidden="true"
                  className="size-3 rounded-full"
                  style={{ backgroundColor: P }}
                  animate={reduce ? undefined : { scale: [1, 1.8, 1], opacity: [0.9, 0.35, 0.9] }}
                  transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                />
                Derin bir nefes alın
              </span>
            </Reveal>
          </div>
          {content.hero.image_url && heroVideos.length === 0 ? (
            <motion.div {...floaty(10, 0, -14)} className="mx-auto w-[min(24rem,80vw)]">
              <ParallaxImage src={content.hero.image_url} className="aspect-[3/5] w-full rounded-full shadow-[0_40px_80px_-30px_rgba(0,0,0,0.35)]" strength={8} />
            </motion.div>
          ) : heroVideos.length > 0 ? (
            <VideoScrollRow urls={heroVideos} itemClassName="w-full shrink-0 snap-center sm:w-[340px]" videoClassName="rounded-[2rem] overflow-hidden" />
          ) : null}
        </div>
      </section>

      {/* Hakkımızda */}
      <section className="px-5 py-24 sm:px-10">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className={label}>{content.about.title}</p>
          <p className={`${display} mt-6 text-3xl font-light leading-snug sm:text-4xl`} style={soft}>
            {content.about.body}
          </p>
        </Reveal>
        {content.about.video_url ? (
          <VideoEmbed url={content.about.video_url} className="mx-auto mt-14 max-w-4xl overflow-hidden rounded-[2.5rem]" />
        ) : content.about.image_url ? (
          <ParallaxImage src={content.about.image_url} className="mx-auto mt-14 aspect-[21/9] max-w-6xl rounded-[3rem]" />
        ) : null}
      </section>

      {/* Rakamlar */}
      {content.stats.items.length > 0 && (
        <section className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-5 sm:px-10 lg:grid-cols-4">
          {content.stats.items.map((s, i) => (
            <Reveal key={`${s.value}-${s.label}`} delay={i * 0.08} className="rounded-[2rem] bg-white/70 p-8 text-center backdrop-blur">
              <CountUp value={s.value} className={`${display} block text-5xl font-light`} />
              <span className="mt-2 block text-sm opacity-70">{s.label}</span>
            </Reveal>
          ))}
        </section>
      )}

      {/* Hizmetler */}
      {services.length > 0 && (
        <section id="hizmetler" className="px-5 py-24 sm:px-10 sm:py-32">
          <div className="mx-auto max-w-6xl">
            <p className={`${label} text-center`}>Bakım menüsü</p>
            <h2 className={`${display} mt-4 text-center text-5xl font-light sm:text-6xl`} style={soft}>
              Hizmetlerimiz
            </h2>
            <div className="mt-14 grid gap-4 md:grid-cols-2">
              {services.map((s, i) => (
                <Reveal key={s.id} delay={(i % 2) * 0.1}>
                  <article className="flex items-center gap-5 rounded-[2rem] bg-white/75 p-4 pr-6 backdrop-blur transition-shadow duration-500 hover:shadow-xl">
                    {s.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.image_url} alt="" className="size-24 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span className={`${display} flex size-24 shrink-0 items-center justify-center rounded-full text-3xl`} style={{ backgroundColor: tint }}>
                        {s.name.charAt(0)}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className={`${display} text-2xl`} style={soft}>
                        {s.name}
                      </h3>
                      {s.description && <p className="mt-1 text-sm opacity-70">{s.description}</p>}
                    </div>
                    {s.price_text && (
                      <span className="hidden shrink-0 rounded-full border px-4 py-1.5 text-sm sm:block" style={{ borderColor: `${P}33` }}>
                        {s.price_text}
                      </span>
                    )}
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Yorumlar */}
      {content.testimonials.items.length > 0 && (
        <section className="py-24">
          <h2 className={`${display} px-5 text-center text-4xl font-light sm:text-5xl`} style={soft}>
            {content.testimonials.title}
          </h2>
          <div className="mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 sm:px-10">
            {content.testimonials.items.map((t, i) => (
              <figure key={t.name + i} className="w-[80vw] shrink-0 snap-center rounded-[2rem] bg-white/80 p-8 sm:w-[26rem]">
                <blockquote className={`${display} text-2xl leading-snug`} style={soft}>
                  “{t.quote}”
                </blockquote>
                <figcaption className="mt-6 text-sm font-semibold opacity-70">
                  {t.name}
                  {t.rating ? ` · ${"★".repeat(t.rating)}` : ""}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Ekip */}
      {content.team.items.length > 0 && (
        <section className="px-5 py-24 sm:px-10">
          <h2 className={`${display} text-center text-4xl font-light sm:text-5xl`} style={soft}>
            {content.team.title}
          </h2>
          <div className="mt-12 flex flex-wrap justify-center gap-10">
            {content.team.items.map((m, i) => (
              <Reveal key={m.name} delay={i * 0.1} className="w-44 text-center">
                {m.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.image_url} alt="" className="mx-auto aspect-[3/4] w-full rounded-full object-cover" />
                ) : (
                  <div className={`${display} mx-auto flex aspect-[3/4] w-full items-center justify-center rounded-full bg-white/70 text-6xl font-light`}>{m.name.charAt(0)}</div>
                )}
                <p className={`${display} mt-4 text-xl`}>{m.name}</p>
                {m.role && <p className="text-sm opacity-70">{m.role}</p>}
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Galeri */}
      {(content.gallery.image_urls.length > 0 || (content.gallery.video_urls?.length ?? 0) > 0) && (
        <section className="overflow-hidden px-5 py-24 sm:px-10 sm:py-32">
          <h2 className={`${display} text-center text-4xl font-light sm:text-5xl`} style={soft}>
            {content.gallery.title}
          </h2>
          {content.gallery.image_urls.length > 0 && (
            <div className="mx-auto mt-14 max-w-6xl">
              <DriftColumns urls={content.gallery.image_urls} />
            </div>
          )}
          {(content.gallery.video_urls?.length ?? 0) > 0 && (
            <VideoScrollRow urls={content.gallery.video_urls!} className="mx-auto mt-10 max-w-6xl" videoClassName="rounded-[2rem] overflow-hidden" />
          )}
        </section>
      )}

      {/* Öncesi / Sonrası */}
      {content.before_after.items.length > 0 && (
        <section className="px-5 py-24 sm:px-10">
          <h2 className={`${display} text-center text-4xl font-light sm:text-5xl`} style={soft}>
            {content.before_after.title}
          </h2>
          <div className="mx-auto mt-12 grid max-w-5xl gap-8 sm:grid-cols-2">
            {content.before_after.items.map((b) => (
              <BeforeAfterSlider key={b.before_url + b.after_url} before={b.before_url} after={b.after_url} caption={b.caption} className="[&>div]:rounded-[2rem]" />
            ))}
          </div>
        </section>
      )}

      <WheelDialog salonId={salonId} prizes={wheelPrizes} open={wheelDialog.open} onOpenChange={wheelDialog.setOpen} />

      {/* İletişim */}
      <footer id="iletisim" className="px-5 pb-10 pt-12 sm:px-10">
        <div className="mx-auto max-w-6xl rounded-[3rem] p-10 sm:p-16" style={{ backgroundColor: P, color: tint }}>
          <h2 className={`${display} max-w-xl text-4xl font-light leading-tight sm:text-6xl`} style={soft}>
            Kendinize bir saat ayırın.
          </h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            <div>
              <p className={label}>Telefon</p>
              {content.contact.phone && (
                <a href={`tel:${content.contact.phone.replace(/\s/g, "")}`} className={`${display} mt-2 block text-2xl hover:underline`}>
                  {content.contact.phone}
                </a>
              )}
            </div>
            <div>
              <p className={label}>Adres</p>
              <p className="mt-2">{content.contact.address}</p>
            </div>
            <div>
              <p className={label}>Saatler</p>
              <WorkingHoursList hours={content.contact.working_hours} className="mt-2 space-y-1" />
            </div>
          </div>
          {bookingEnabled && (
            <Link href="/randevu" className="mt-12 inline-block rounded-full px-7 py-3.5 font-semibold" style={{ backgroundColor: tint, color: P }}>
              Online randevu al
            </Link>
          )}
        </div>
        <p className="mt-8 text-center text-sm opacity-60">© {new Date().getFullYear()} {salonName}</p>
      </footer>
    </div>
  );
}
