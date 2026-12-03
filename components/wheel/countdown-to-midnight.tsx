"use client";

import { useEffect, useState } from "react";

function msUntilMidnight(): number {
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, midnight.getTime() - now.getTime());
}

function format(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

// Yaklaşık bir geri sayım — sunucudaki gerçek kısıtlama salonun kendi saat
// dilimine göre gece yarısı sıfırlanıyor, burada ziyaretçinin tarayıcı yerel
// saatine göre gece yarısına sayıyoruz (pratikte neredeyse hep aynı). Değer
// SSR'de bilinemediği için null başlar, mount sonrası doldurulur — sunucu ve
// istemci render'ları arasında saniye farkından kaynaklı hydration uyuşmazlığı
// olmasın diye.
export function CountdownToMidnight() {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRemaining(msUntilMidnight());
    const timer = window.setInterval(() => {
      setRemaining(msUntilMidnight());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (remaining === null) return null;

  return <span className="font-mono tabular-nums">{format(remaining)}</span>;
}
