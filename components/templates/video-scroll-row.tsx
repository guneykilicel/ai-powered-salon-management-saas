"use client";

import { useRef } from "react";
import { VideoEmbed } from "./video-embed";

// Birden fazla videoyu yan yana, yatay kaydırılabilir bir şerit olarak
// gösterir. Instagram/YouTube iframe'leri kendi dokunma olaylarını
// yakaladığı için mobilde parmakla video üzerinden sürükleyerek kaydırma
// güvenilir çalışmıyor — bu yüzden ok butonları asıl gezinme yöntemi
// (dokunmatik sürükleme hâlâ boşluklardan çalışıyor ama zorunlu değil).
// Mobilde her video tam genişlik kaplar (yarım kesik görünmesin diye),
// sm: ve üzerinde sabit genişlikte yan yana sığar.
export function VideoScrollRow({
  urls,
  className,
  itemClassName = "w-full shrink-0 snap-center sm:w-[340px]",
  videoClassName,
}: {
  urls: string[];
  className?: string;
  itemClassName?: string;
  videoClassName?: string;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (urls.length === 0) return null;

  function scroll(direction: 1 | -1) {
    const el = scrollerRef.current;
    if (!el) return;
    const item = el.firstElementChild as HTMLElement | null;
    const amount = item ? item.getBoundingClientRect().width + 12 : el.clientWidth;
    el.scrollBy({ left: direction * amount, behavior: "smooth" });
  }

  return (
    <div className={`relative ${className ?? ""}`}>
      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-2"
      >
        {urls.map((url) => (
          <div key={url} className={itemClassName}>
            <VideoEmbed url={url} className={videoClassName} />
          </div>
        ))}
      </div>
      {urls.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="Önceki video"
            className="absolute left-1 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-lg text-white"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="Sonraki video"
            className="absolute right-1 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-lg text-white"
          >
            ›
          </button>
        </>
      )}
    </div>
  );
}
