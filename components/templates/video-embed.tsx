"use client";

import { useEffect, useRef } from "react";
import { parseVideoEmbed } from "@/lib/content/video-embed";

declare global {
  interface Window {
    instgrm?: { Embeds: { process: () => void } };
  }
}

let instagramScriptPromise: Promise<void> | null = null;

// Instagram'ın resmi embed.js'i tek sayfa içinde bir kez yüklenir; script her
// çağrıldığında zaten varsa tekrar eklenmez. Ham iframe src="…/embed" ile
// gömme (önceki yaklaşım) Instagram'ın kendi boyutlandırma postMessage'ını
// atladığı için içerik container'a sığmayıp scroll'lu küçük bir kutuda
// kalıyordu — embed.js bunu otomatik çözüyor.
function loadInstagramEmbedScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.instgrm) return Promise.resolve();
  if (!instagramScriptPromise) {
    instagramScriptPromise = new Promise((resolve) => {
      const existing = document.querySelector<HTMLScriptElement>('script[src="https://www.instagram.com/embed.js"]');
      if (existing) {
        existing.addEventListener("load", () => resolve(), { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = "https://www.instagram.com/embed.js";
      script.async = true;
      script.onload = () => resolve();
      document.body.appendChild(script);
    });
  }
  return instagramScriptPromise;
}

// Instagram/YouTube linkini render eder. YouTube sabit en-boy oranlı bir
// iframe'e otomatik oynatma/loop/kontrolsüz modda gömülür (gerçek "direkt
// video" hissi verir). Instagram ise Meta'nın resmi embed.js'iyle işlenir —
// bu sayede doğru boyutlanır, ama Meta'nın kendi kullanıcı adı/avatar
// çerçevesi ve otomatik oynatmama kısıtı (platformun kendi politikası,
// üçüncü parti sitelerde aşılamıyor) korunur.
export function VideoEmbed({ url, className = "" }: { url: string; className?: string }) {
  const info = parseVideoEmbed(url);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (info?.platform !== "instagram") return;
    let cancelled = false;
    loadInstagramEmbedScript().then(() => {
      if (!cancelled) window.instgrm?.Embeds?.process();
    });
    return () => {
      cancelled = true;
    };
  }, [info?.platform, info?.permalink]);

  if (!info) return null;

  if (info.platform === "youtube") {
    const src = `https://www.youtube.com/embed/${info.youtubeId}?autoplay=1&mute=1&loop=1&playlist=${info.youtubeId}&controls=0&modestbranding=1&rel=0&playsinline=1`;
    return (
      <div className={`overflow-hidden bg-black ${className}`} style={{ aspectRatio: info.aspect.replace("/", " / ") }}>
        <iframe
          key={url}
          src={src}
          className="size-full border-0"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`flex justify-center overflow-hidden ${className}`}>
      <blockquote
        key={info.permalink}
        className="instagram-media"
        data-instgrm-permalink={info.permalink}
        data-instgrm-version="14"
        style={{ margin: 0, width: "100%" }}
      />
    </div>
  );
}
