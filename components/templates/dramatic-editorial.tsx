"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import type { TemplateProps } from "@/lib/templates/types";
import { SiteLogo, WorkingHoursList } from "./shared";
import { VideoEmbed } from "./video-embed";
import { VideoScrollRow } from "./video-scroll-row";
import { BeforeAfterSlider, ClipReveal, CountUp, Marquee, Reveal, ScrollLitText, SplitHeadline } from "./kit";
import { anton, archivo } from "@/lib/templates/fonts";
import { WheelDialog } from "@/components/wheel/wheel-dialog";
import { useWheelDialog } from "@/components/wheel/use-wheel-dialog";

// Lüks & Dramatik — koyu sahne, dev dar büyük harf başlıklar, perde gibi
// açılan görseller, kaydırdıkça aydınlanan manifesto metni.
export default function DramaticEditorialTemplate({
  salonId,
  salonName,
  logoUrl,
  content,
  theme,
  services,
  wheelPrizes,
  bookingEnabled,
}: TemplateProps) {
  const A = theme.primary_color; // vurgu
  const BG = theme.secondary_color; // sahne
  const display = `${anton.className} uppercase`;
  const heroVideos = content.hero.video_urls?.slice(0, 4) ?? [];
  const [openId, setOpenId] = useState<string | null>(services[0]?.id ?? null);
  const wheelDialog = useWheelDialog(salonId);
  const label = "text-xs font-semibold uppercase tracking-[0.3em]";

  return (
    <div className={`${archivo.className} text-white`} style={{ backgroundColor: BG }}>
      <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-4 px-5 py-6 sm:px-10">
        <SiteLogo logoUrl={logoUrl} salonName={salonName} className={`${display} text-2xl tracking-wide`} />
        <nav className={`flex items-center gap-5 ${label}`}>
          {wheelPrizes.length > 0 && (
            <button type="button" onClick={() => wheelDialog.setOpen(true)} className="hidden hover:opacity-70 sm:inline">
              Çark
            </button>
          )}
          <a href="#iletisim" className="hidden hover:opacity-70 sm:inline">
            İletişim
          </a>
          {bookingEnabled && (
            <Link href="/randevu" className="whitespace-nowrap px-4 py-2.5 text-black" style={{ backgroundColor: A }}>
              Randevu Al
            </Link>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section className="relative flex min-h-[100svh] flex-col justify-end px-5 pb-10 pt-32 sm:px-10">
        <h1 className={`${display} text-[clamp(3.6rem,13vw,14rem)] leading-[1.14] tracking-tight`}>
          <SplitHeadline text={content.hero.headline} />
        </h1>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          {content.hero.subheadline && (
            <Reveal delay={0.6} className="max-w-sm text-lg text-white/70">
              {content.hero.subheadline}
            </Reveal>
          )}
          <a href="#hizmetler" className={`${label} border-b-2 pb-1`} style={{ borderColor: A, color: A }}>
            {content.hero.cta_label} ↓
          </a>
        </div>
      </section>
      {content.hero.image_url && heroVideos.length === 0 ? (
        <ClipReveal src={content.hero.image_url} className="h-[75vh] w-full" />
      ) : null}
      {heroVideos.length > 0 && (
        <VideoScrollRow urls={heroVideos} className="px-5 sm:px-10" itemClassName="w-full shrink-0 snap-center sm:w-[400px]" />
      )}

      {/* Şerit */}
      {services.length > 0 && (
        <Marquee className="py-5 text-black" duration={30}>
          {[...services, ...services].map((s, i) => (
            <span key={`${s.id}-${i}`} className={`${display} flex items-center gap-8 px-4 text-5xl sm:text-7xl`} style={{ backgroundColor: A }}>
              {s.name}
              <span aria-hidden="true">✦</span>
            </span>
          ))}
        </Marquee>
      )}

      {/* Manifesto */}
      <section className="px-5 py-28 sm:px-10 sm:py-40">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <p className={label} style={{ color: A }}>
              {content.about.title}
            </p>
            <ScrollLitText text={content.about.body} className="mt-8 text-3xl font-semibold leading-[1.15] sm:text-5xl" />
          </div>
          {content.about.video_url ? (
            <VideoEmbed url={content.about.video_url} className="w-full" />
          ) : content.about.image_url ? (
            <ClipReveal src={content.about.image_url} from="left" className="aspect-[3/4] w-full grayscale" />
          ) : null}
        </div>
      </section>

      {/* Rakamlar */}
      {content.stats.items.length > 0 && (
        <section className="grid grid-cols-2 border-y border-white/15 lg:grid-cols-4">
          {content.stats.items.map((s) => (
            <div key={`${s.value}-${s.label}`} className="border-white/15 px-5 py-12 sm:px-10 [&:not(:first-child)]:border-l">
              <CountUp value={s.value} className={`${display} block text-6xl sm:text-8xl`} />
              <span className={`${label} mt-2 block text-white/60`}>{s.label}</span>
            </div>
          ))}
        </section>
      )}

      {/* Hizmetler */}
      {services.length > 0 && (
        <section id="hizmetler" className="px-5 py-28 sm:px-10 sm:py-40">
          <h2 className={`${display} text-[clamp(3rem,9vw,9rem)] leading-none`}>Hizmetler</h2>
          <ul className="mt-12 border-t border-white/20">
            {services.map((s) => {
              const open = openId === s.id;
              return (
                <li key={s.id} className="border-b border-white/20">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenId(open ? null : s.id)}
                    className="flex w-full items-center gap-6 py-6 text-left"
                  >
                    <span className={`${display} flex-1 text-4xl transition-colors sm:text-6xl`} style={{ color: open ? A : undefined }}>
                      {s.name}
                    </span>
                    {s.price_text && <span className="hidden text-sm text-white/70 sm:block">{s.price_text}</span>}
                    <Plus className="size-7 shrink-0 transition-transform duration-500" style={{ transform: open ? "rotate(45deg)" : "none", color: A }} />
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="grid gap-6 pb-8 sm:grid-cols-[1fr_auto] sm:items-start">
                          <div className="space-y-2">
                            {s.description && <p className="max-w-xl text-lg text-white/75">{s.description}</p>}
                            {s.price_text && <p className="text-sm sm:hidden" style={{ color: A }}>{s.price_text}</p>}
                          </div>
                          {s.image_url && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={s.image_url} alt="" className="aspect-[4/3] w-full object-cover grayscale sm:w-80" />
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Yorumlar — iki yönlü akan alıntılar */}
      {content.testimonials.items.length > 0 && (
        <section className="space-y-6 border-y border-white/15 py-16">
          <p className={`${label} px-5 sm:px-10`} style={{ color: A }}>
            {content.testimonials.title}
          </p>
          <Marquee duration={60}>
            {content.testimonials.items.map((t) => (
              <figure key={t.name + t.quote} className="mx-4 w-[80vw] max-w-xl shrink-0 border border-white/15 p-8 sm:w-[32rem]">
                <blockquote className="text-2xl font-semibold leading-snug">&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption className={`${label} mt-6 text-white/60`}>
                  {t.name}
                  {t.rating ? <span style={{ color: A }}> {"★".repeat(t.rating)}</span> : null}
                </figcaption>
              </figure>
            ))}
          </Marquee>
        </section>
      )}

      {/* Ekip */}
      {content.team.items.length > 0 && (
        <section className="px-5 py-28 sm:px-10">
          <p className={label} style={{ color: A }}>
            {content.team.title}
          </p>
          <ul className="mt-8 divide-y divide-white/15 border-y border-white/15">
            {content.team.items.map((m) => (
              <li key={m.name} className="group flex flex-wrap items-baseline justify-between gap-2 py-6">
                <span className={`${display} text-4xl transition-transform duration-500 group-hover:translate-x-3 sm:text-6xl`}>{m.name}</span>
                {m.role && <span className={`${label} text-white/60`}>{m.role}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Galeri */}
      {(content.gallery.image_urls.length > 0 || (content.gallery.video_urls?.length ?? 0) > 0) && (
        <section className="px-5 py-28 sm:px-10">
          <h2 className={`${display} text-[clamp(3rem,9vw,9rem)] leading-none`}>{content.gallery.title}</h2>
          <div className="mt-12 columns-1 gap-5 sm:columns-2 lg:columns-3">
            {content.gallery.image_urls.map((url, i) => (
              <ClipReveal key={url} src={url} className={`mb-5 w-full break-inside-avoid ${i % 3 === 1 ? "aspect-[3/4]" : "aspect-[4/3]"}`} />
            ))}
          </div>
          {(content.gallery.video_urls?.length ?? 0) > 0 && <VideoScrollRow urls={content.gallery.video_urls!} className="mt-8" />}
        </section>
      )}

      {/* Öncesi / Sonrası */}
      {content.before_after.items.length > 0 && (
        <section className="px-5 py-28 sm:px-10">
          <h2 className={`${display} text-[clamp(3rem,9vw,9rem)] leading-none`}>{content.before_after.title}</h2>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {content.before_after.items.map((b) => (
              <BeforeAfterSlider key={b.before_url + b.after_url} before={b.before_url} after={b.after_url} caption={b.caption} handleColor={A} />
            ))}
          </div>
        </section>
      )}

      <WheelDialog salonId={salonId} prizes={wheelPrizes} open={wheelDialog.open} onOpenChange={wheelDialog.setOpen} />

      {/* İletişim */}
      <footer id="iletisim" className="overflow-hidden px-5 pt-28 text-black sm:px-10" style={{ backgroundColor: A }}>
        <h2 className={`${display} text-[clamp(4rem,16vw,17rem)] leading-[0.82]`}>Gel.</h2>
        <div className="mt-12 grid gap-10 pb-16 md:grid-cols-3">
          <div>
            <p className={label}>Telefon</p>
            {content.contact.phone && (
              <a href={`tel:${content.contact.phone.replace(/\s/g, "")}`} className={`${display} mt-3 block text-4xl hover:underline`}>
                {content.contact.phone}
              </a>
            )}
          </div>
          <div>
            <p className={label}>Adres</p>
            <p className="mt-3 text-lg font-medium">{content.contact.address}</p>
          </div>
          <div>
            <p className={label}>Saatler</p>
            <WorkingHoursList hours={content.contact.working_hours} className="mt-3 space-y-1 font-medium" />
          </div>
        </div>
        <div className={`flex flex-wrap items-center justify-between gap-4 border-t border-black/20 py-6 ${label}`}>
          <span>{salonName}</span>
          {bookingEnabled && (
            <Link href="/randevu" className="bg-black px-5 py-3" style={{ color: A }}>
              Randevu Al →
            </Link>
          )}
        </div>
      </footer>
    </div>
  );
}
