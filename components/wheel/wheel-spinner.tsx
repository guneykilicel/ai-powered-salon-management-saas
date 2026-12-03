"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { PhoneInput } from "@/components/wheel/phone-input";
import { CountdownToMidnight } from "@/components/wheel/countdown-to-midnight";
import { hasSpunToday, markSpunToday } from "@/components/wheel/wheel-storage";

type Prize = {
  id: string;
  label: string;
  amount_tl: number | null;
  is_display_only: boolean;
  sort_order: number;
};

function segmentColors(n: number) {
  return Array.from({ length: n }, (_, i) => `hsl(${Math.round((360 / n) * i)}, 68%, 52%)`);
}

export function WheelSpinner({ salonId, prizes }: { salonId: string; prizes: Prize[] }) {
  const sorted = [...prizes].sort((a, b) => a.sort_order - b.sort_order);
  const n = sorted.length;
  const segmentAngle = 360 / n;
  const colors = segmentColors(n);
  const gradient = sorted
    .map((_, i) => `${colors[i]} ${i * segmentAngle}deg ${(i + 1) * segmentAngle}deg`)
    .join(", ");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<{ label: string; amount_tl: number | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [alreadySpunToday, setAlreadySpunToday] = useState(false);

  useEffect(() => {
    // localStorage sadece client'ta var — SSR sırasında bilinemeyen bu değeri
    // mount sonrası senkronize ediyoruz, bu yüzden burada setState kaçınılmaz.
    if (hasSpunToday(salonId)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAlreadySpunToday(true);
    }
  }, [salonId]);

  async function handleSpin() {
    if (spinning || !name.trim() || phone.length !== 13) return;
    setSpinning(true);
    setError(null);
    setResult(null);

    const supabase = createClient();
    const { data, error } = await supabase.rpc("spin_wheel_public", {
      p_salon_id: salonId,
      p_name: name.trim(),
      p_phone: phone,
    });

    if (error || !data) {
      setSpinning(false);
      if (error?.message.includes("already_spun_today")) {
        setAlreadySpunToday(true);
        markSpunToday(salonId);
      } else {
        setError("Bir şeyler ters gitti, lütfen tekrar deneyin.");
      }
      return;
    }

    const winIndex = sorted.findIndex((p) => p.id === data.prize_id);
    const centerAngle = winIndex >= 0 ? winIndex * segmentAngle + segmentAngle / 2 : 0;
    const extraSpins = 5;
    const currentNormalized = rotation % 360;
    const targetRotation =
      rotation - currentNormalized + extraSpins * 360 + (360 - centerAngle);

    setRotation(targetRotation);

    window.setTimeout(() => {
      setSpinning(false);
      setResult({ label: data.prize_label, amount_tl: data.amount_tl });
      setAlreadySpunToday(true);
      markSpunToday(salonId);
    }, 4000);
  }

  const canSubmit = name.trim().length > 0 && phone.length === 13;

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative h-72 w-72">
        <div
          className="h-full w-full rounded-full border-4 border-zinc-800 shadow-lg transition-transform duration-[4000ms] ease-out"
          style={{
            background: `conic-gradient(${gradient})`,
            transform: `rotate(${rotation}deg)`,
          }}
        >
          {sorted.map((p, i) => {
            const mid = i * segmentAngle + segmentAngle / 2;
            return (
              // Dıştaki 0x0 kutu tam merkezde durup sadece kendi etrafında
              // döner (mükemmel bir pivot); içteki etiket bu DÖNMÜŞ yerel
              // eksende yukarı kayıp kendini yatayda ortalıyor. Tek elemanda
              // translateX + rotate + translateY'yi birleştirmek yerine bu
              // iki katman kullanılıyor — CSS transform'ları sağdan sola
              // uygulandığı için tek elemanlı hâliyle yatay ortalama dönüşten
              // SONRA (ekran eksenine göre) uygulanıyordu, bu yüzden 0°/360°
              // dışında etiketler dilimin ortasından kayıyordu.
              <div
                key={p.id}
                className="absolute left-1/2 top-1/2 h-0 w-0"
                style={{ transform: `rotate(${mid}deg)` }}
              >
                <div
                  className="absolute left-1/2 w-20 -translate-x-1/2 text-center text-xs font-bold text-white"
                  style={{ top: "-108px" }}
                >
                  <span
                    className="inline-block"
                    style={
                      mid > 90 && mid < 270
                        ? { transform: "rotate(180deg)" }
                        : undefined
                    }
                  >
                    {p.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        <div className="absolute left-1/2 top-0 z-10 h-0 w-0 -translate-x-1/2 -translate-y-1 border-x-8 border-t-[18px] border-x-transparent border-t-red-600" />
      </div>

      {result ? (
        <div className="rounded-lg border border-border p-4 text-center">
          <p className="font-semibold">
            {result.amount_tl
              ? `${result.amount_tl} TL kazandınız! 🎉`
              : result.label === "Boş"
                ? "Bu sefer olmadı, tekrar deneyin!"
                : result.label}
          </p>
        </div>
      ) : alreadySpunToday ? (
        <div className="text-center">
          <p className="text-sm text-zinc-500">
            Bugün için çevirme hakkınızı kullandınız.
          </p>
          <p className="mt-2 text-2xl font-bold text-zinc-800">
            <CountdownToMidnight />
          </p>
          <p className="mt-1 text-xs text-zinc-400">sonra tekrar deneyebilirsiniz</p>
        </div>
      ) : (
        <div className="flex w-full max-w-xs flex-col gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ad Soyad"
            className="rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
          />
          <PhoneInput onNormalizedChange={setPhone} />
          <Button onClick={handleSpin} disabled={spinning || !canSubmit}>
            {spinning ? "Çevriliyor…" : "Çevir"}
          </Button>
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
