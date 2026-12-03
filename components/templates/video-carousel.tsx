"use client";

import { useState } from "react";
import { VideoEmbed } from "./video-embed";

// Birden fazla video linkini tek seferde bir tanesini gösteren, ok/nokta ile
// gezilebilen bir carousel olarak render eder. Görseli değiştirmez/kaldırmaz —
// şablonlar bunu görselin YANINA ekliyor, yerine geçmiyor.
export function VideoCarousel({
  urls,
  className,
  videoClassName,
}: {
  urls: string[];
  className?: string;
  videoClassName?: string;
}) {
  const [index, setIndex] = useState(0);
  if (urls.length === 0) return null;

  const active = Math.min(index, urls.length - 1);

  return (
    <div className={className}>
      <VideoEmbed url={urls[active]} className={videoClassName} />
      {urls.length > 1 && (
        <div className="mt-3 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setIndex((i) => (i - 1 + urls.length) % urls.length)}
            aria-label="Önceki video"
            className="text-lg"
          >
            ‹
          </button>
          <div className="flex gap-1.5">
            {urls.map((url, i) => (
              <button
                key={url}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`${i + 1}. video`}
                className={`size-1.5 rounded-full ${i === active ? "bg-current" : "bg-current opacity-30"}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setIndex((i) => (i + 1) % urls.length)}
            aria-label="Sonraki video"
            className="text-lg"
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}
