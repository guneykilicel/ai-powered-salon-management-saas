"use client";

import { useState } from "react";
import { formatTL } from "@/lib/money";

type Day = { day: string; total: number };

// Ayın günlük geliri — tek seri sütun grafik. Tek seri olduğu için lejant
// yok (başlık söylüyor); renk doğrulanmış marka mercanı (#e64833, açık ve koyu
// zeminde), metinler her zaman metin renginde. Ortalama yatay referans
// çizgisi; en yüksek/en düşük gün üstteki kartlarda, gün gün değerler hover
// ipucunda ve altındaki tabloda (dar sütunlarda etiketler çakışıyordu).
const W = 720;
const H = 240;
const PAD = { top: 24, right: 12, bottom: 28, left: 52 };

function niceMax(v: number): number {
  if (v <= 0) return 1000;
  const mag = 10 ** Math.floor(Math.log10(v));
  for (const step of [1, 2, 2.5, 5, 10]) {
    if (step * mag >= v) return step * mag;
  }
  return 10 * mag;
}

const compactFormat = new Intl.NumberFormat("tr-TR", { notation: "compact", maximumFractionDigits: 1 });
const compact = (v: number) => compactFormat.format(v);

export function DailyBarChart({
  data,
  avg,
  today,
  emptyLabel = "Gelir yok",
}: {
  data: Day[];
  avg: number;
  today: string;
  // Sıfır olan geçmiş günün ipucu metni (reklam grafiğinde "Harcama yok")
  emptyLabel?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => d.total), avg));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const band = innerW / data.length;
  const barW = Math.min(24, band - 2); // 2px yüzey boşluğu, en fazla 24px
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
  const ticks = [0, max / 2, max];

  const hovered = hover !== null ? data[hover] : null;

  return (
    <div className="relative [--bar:#e64833]">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Günlük gelir grafiği">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeWidth={1} />
            <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="fill-muted-foreground text-[11px]">
              {compact(t)}
            </text>
          </g>
        ))}

        {data.map((d, i) => {
          const x = PAD.left + i * band + (band - barW) / 2;
          const h = Math.max(0, y(0) - y(d.total));
          const r = Math.min(4, h);
          const dim = hover !== null && hover !== i;
          return (
            <g key={d.day}>
              {d.total > 0 ? (
                <path
                  // Sadece üst köşeler yuvarlak, taban düz.
                  d={`M${x},${y(0)} V${y(d.total) + r} Q${x},${y(d.total)} ${x + r},${y(d.total)} H${x + barW - r} Q${x + barW},${y(d.total)} ${x + barW},${y(d.total) + r} V${y(0)} Z`}
                  fill="var(--bar)"
                  opacity={dim ? 0.45 : 1}
                />
              ) : null}
              {(i % 5 === 0 || i === data.length - 1) && (
                <text
                  x={PAD.left + i * band + band / 2}
                  y={H - 8}
                  textAnchor="middle"
                  className={d.day === today ? "fill-foreground text-[11px] font-semibold" : "fill-muted-foreground text-[11px]"}
                >
                  {Number(d.day.slice(8))}
                </text>
              )}
              {/* Hover hedefi: tüm sütun bandı (çubuktan geniş) */}
              <rect
                x={PAD.left + i * band}
                y={PAD.top}
                width={band}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onClick={() => setHover(i)}
              />
            </g>
          );
        })}

        {avg > 0 ? (
          <g pointerEvents="none">
            <line x1={PAD.left} x2={W - PAD.right} y1={y(avg)} y2={y(avg)} stroke="var(--foreground)" strokeOpacity={0.55} strokeWidth={1} />
            <text x={W - PAD.right} y={y(avg) - 5} textAnchor="end" className="fill-muted-foreground text-[11px]">
              ortalama {formatTL(avg)}
            </text>
          </g>
        ) : null}
        <line x1={PAD.left} x2={W - PAD.right} y1={y(0)} y2={y(0)} stroke="var(--border)" strokeWidth={1} />
      </svg>

      {hovered && hover !== null ? (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-border bg-card px-3 py-2 text-sm shadow-md"
          style={{ left: `${((PAD.left + hover * band + band / 2) / W) * 100}%` }}
        >
          <p className="text-muted-foreground">
            {new Date(`${hovered.day}T12:00:00Z`).toLocaleDateString("tr-TR", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" })}
          </p>
          <p className="font-semibold">{hovered.total > 0 ? formatTL(hovered.total) : hovered.day > today ? "—" : emptyLabel}</p>
        </div>
      ) : null}
    </div>
  );
}
