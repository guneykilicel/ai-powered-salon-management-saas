"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import type { TemplateProps } from "@/lib/templates/types";
import { SiteLogo, WorkingHoursList } from "./shared";
import { VideoEmbed } from "./video-embed";
import { VideoScrollRow } from "./video-scroll-row";
import { BeforeAfterSlider, CountUp, ParallaxImage, Reveal, SplitHeadline, fitWidthFont } from "./kit";
import { archivo } from "@/lib/templates/fonts";
import { WheelDialog } from "@/components/wheel/wheel-dialog";
import { useWheelDialog } from "@/components/wheel/use-wheel-dialog";

const WIDE = { fontStretch: "125%" } as const;

// Sol sütunda sabit duran başlık, sağda kayan içerik — Swiss grid.
function Split({ title, children, id, line }: { title: string; children: ReactNode; id?: string; line: string }) {
  return (
    <section id={id} className="grid border-t px-5 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" style={{ borderColor: line }}>
      <div className="py-10 lg:py-16">
        <h2 className="text-sm font-bold uppercase tracking-[0.2em] lg:sticky lg:top-10" style={WIDE}>
          {title}
        </h2>
      </div>
      <div className="pb-16 lg:py-16">{children}</div>
    </section>
  );
}

// Modern & Minimal — siyah-beyaz, ince çizgiler, geniş grotesk; sabit sol
// başlıklı bölümler, üzerine gelince tersine dönen hizmet satırları.
export default function EditorialBoldTemplate({
  salonId,
  salonName,
  logoUrl,
  content,
  theme,
  services,
  wheelPrizes,
  bookingEnabled,
}: TemplateProps) {
  const INK = theme.primary_color;
  const PAPER = theme.secondary_color;
  const line = `${INK}26`;
  const heroVideos = content.hero.video_urls?.slice(0, 4) ?? [];
  const wheelDialog = useWheelDialog(salonId);

  return (
    <div className={archivo.className} style={{ backgroundColor: PAPER, color: INK }}>
      <header className="grid grid-cols-2 items-center gap-4 border-b px-5 py-5 text-sm sm:grid-cols-3 sm:px-10" style={{ borderColor: line }}>
        <SiteLogo logoUrl={logoUrl} salonName={salonName} className="text-base font-extrabold uppercase tracking-tight" />
        <nav className="hidden justify-center gap-8 sm:flex">
          <a href="#hizmetler" className="hover:underline">Hizmetler</a>
          <a href="#iletisim" className="hover:underline">İletişim</a>
          {wheelPrizes.length > 0 && (
            <button type="button" onClick={() => wheelDialog.setOpen(true)} className="hover:underline">
              Çark
            </button>
          )}
        </nav>
        <div className="flex justify-end">
          {bookingEnabled ? (
            <Link href="/randevu" className="whitespace-nowrap px-5 py-2.5 font-semibold" style={{ backgroundColor: INK, color: PAPER }}>
              Randevu al ↗
            </Link>
          ) : (
            <a href="#iletisim" className="font-semibold underline">İletişim</a>
          )}
        </div>
      </header>

      {/* Hero */}
      <section className="px-5 pb-10 pt-16 sm:px-10 sm:pt-24">
        <h1 className="text-[clamp(3rem,10.5vw,11rem)] font-extrabold uppercase leading-[0.98] tracking-[-0.04em]" style={WIDE}>
          <SplitHeadline text={content.hero.headline} />
        </h1>
        <div className="mt-12 grid gap-8 border-t pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" style={{ borderColor: line }}>
          <Reveal delay={0.4} className="space-y-6">
            {content.hero.subheadline && <p className="max-w-xs text-xl leading-snug">{content.hero.subheadline}</p>}
            <a href="#hizmetler" className="inline-block border-b-2 pb-1 text-sm font-semibold uppercase tracking-[0.15em]" style={{ borderColor: INK }}>
              {content.hero.cta_label} →
            </a>
          </Reveal>
          {content.hero.image_url && heroVideos.length === 0 ? (
            <ParallaxImage src={content.hero.image_url} className="aspect-[16/9] w-full" strength={8} />
          ) : heroVideos.length > 0 ? (
            <VideoScrollRow urls={heroVideos} itemClassName="w-full shrink-0 snap-center sm:w-[360px]" />
          ) : null}
        </div>
      </section>

      {/* Rakamlar */}
      {content.stats.items.length > 0 && (
        <section className="grid grid-cols-2 border-t lg:grid-cols-4" style={{ borderColor: line }}>
          {content.stats.items.map((s, i) => (
            <div key={`${s.value}-${s.label}`} className={`px-5 py-10 sm:px-10 ${i ? "border-l" : ""}`} style={{ borderColor: line }}>
              <CountUp value={s.value} className="block text-6xl font-extrabold tracking-tight sm:text-7xl" />
              <span className="mt-2 block text-sm uppercase tracking-[0.15em] opacity-60">{s.label}</span>
            </div>
          ))}
        </section>
      )}

      <Split title={content.about.title} line={line}>
        <div className="space-y-10">
          <Reveal>
            <p className="max-w-3xl text-3xl font-medium leading-[1.2] tracking-tight sm:text-5xl">{content.about.body}</p>
          </Reveal>
          {content.about.video_url ? (
            <VideoEmbed url={content.about.video_url} className="w-full" />
          ) : content.about.image_url ? (
            <ParallaxImage src={content.about.image_url} className="aspect-[3/2] w-full grayscale" />
          ) : null}
        </div>
      </Split>

      {services.length > 0 && (
        <Split title="Hizmetler" id="hizmetler" line={line}>
          <ul className="border-t" style={{ borderColor: INK }}>
            {services.map((s) => (
              <li
                key={s.id}
                className="group grid gap-2 border-b px-3 py-6 transition-colors duration-300 hover:bg-[var(--ink)] hover:text-[var(--paper)] sm:grid-cols-[1.3fr_1.5fr_auto] sm:items-baseline sm:gap-8"
                style={{ borderColor: INK, "--ink": INK, "--paper": PAPER } as React.CSSProperties}
              >
                <span className="text-2xl font-bold tracking-tight sm:text-3xl" style={WIDE}>
                  {s.name}
                </span>
                <span className="text-sm opacity-70">{s.description}</span>
                <span className="text-sm font-semibold sm:text-right">{s.price_text}</span>
              </li>
            ))}
          </ul>
        </Split>
      )}

      {content.team.items.length > 0 && (
        <Split title={content.team.title} line={line}>
          <div className="grid gap-px sm:grid-cols-3" style={{ backgroundColor: line }}>
            {content.team.items.map((m) => (
              <div key={m.name} className="p-6" style={{ backgroundColor: PAPER }}>
                {m.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.image_url} alt="" className="mb-5 aspect-square w-full object-cover grayscale" />
                ) : (
                  <div className="mb-5 flex aspect-square w-full items-end p-4 text-7xl font-extrabold" style={{ ...WIDE, backgroundColor: `${INK}0d` }}>
                    {m.name.charAt(0)}
                  </div>
                )}
                <p className="text-lg font-bold">{m.name}</p>
                {m.role && <p className="text-sm opacity-60">{m.role}</p>}
              </div>
            ))}
          </div>
        </Split>
      )}

      {content.testimonials.items.length > 0 && (
        <Split title={content.testimonials.title} line={line}>
          <div className="space-y-12">
            {content.testimonials.items.map((t, i) => (
              <Reveal key={t.name + i}>
                <blockquote className="max-w-3xl text-2xl font-medium leading-snug tracking-tight sm:text-4xl">“{t.quote}”</blockquote>
                <p className="mt-4 text-sm uppercase tracking-[0.15em] opacity-60">
                  — {t.name}
                  {t.rating ? ` · ${"★".repeat(t.rating)}` : ""}
                </p>
              </Reveal>
            ))}
          </div>
        </Split>
      )}

      {(content.gallery.image_urls.length > 0 || (content.gallery.video_urls?.length ?? 0) > 0) && (
        <Split title={content.gallery.title} line={line}>
          <div className="grid grid-cols-6 gap-3">
            {content.gallery.image_urls.map((url, i) => (
              <Reveal key={url} delay={(i % 3) * 0.08} className={i % 4 === 0 ? "col-span-6 sm:col-span-4" : i % 4 === 3 ? "col-span-6" : "col-span-3 sm:col-span-2"}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className={`w-full object-cover grayscale transition duration-700 hover:grayscale-0 ${i % 4 === 3 ? "aspect-[21/9]" : "aspect-[4/5]"}`} />
              </Reveal>
            ))}
          </div>
          {(content.gallery.video_urls?.length ?? 0) > 0 && <VideoScrollRow urls={content.gallery.video_urls!} className="mt-6" />}
        </Split>
      )}

      {content.before_after.items.length > 0 && (
        <Split title={content.before_after.title} line={line}>
          <div className="grid gap-8 sm:grid-cols-2">
            {content.before_after.items.map((b) => (
              <BeforeAfterSlider key={b.before_url + b.after_url} before={b.before_url} after={b.after_url} caption={b.caption} handleColor={PAPER} />
            ))}
          </div>
        </Split>
      )}

      <WheelDialog salonId={salonId} prizes={wheelPrizes} open={wheelDialog.open} onOpenChange={wheelDialog.setOpen} />

      <footer id="iletisim" className="border-t px-5 pt-16 sm:px-10" style={{ backgroundColor: INK, color: PAPER, borderColor: line }}>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <h2 className="text-sm font-bold uppercase tracking-[0.2em]" style={WIDE}>
            İletişim
          </h2>
          <div className="grid gap-10 sm:grid-cols-3">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.2em] opacity-60">Telefon</p>
              {content.contact.phone && (
                <a href={`tel:${content.contact.phone.replace(/\s/g, "")}`} className="text-2xl font-bold hover:underline">
                  {content.contact.phone}
                </a>
              )}
            </div>
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.2em] opacity-60">Adres</p>
              <p className="text-lg">{content.contact.address}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.2em] opacity-60">Saatler</p>
              <WorkingHoursList hours={content.contact.working_hours} className="space-y-1" />
            </div>
          </div>
        </div>
        <p
          aria-hidden="true"
          className="mt-20 select-none overflow-hidden whitespace-nowrap font-extrabold uppercase leading-[0.8] tracking-[-0.05em]"
          style={{ ...WIDE, fontSize: fitWidthFont(salonName, 13, 128) }}
        >
          {salonName}
        </p>
      </footer>
    </div>
  );
}
