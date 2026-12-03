"use client";

import { useState } from "react";

function formatDigits(digits: string): string {
  return [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 8), digits.slice(8, 10)]
    .filter(Boolean)
    .join(" ");
}

// Sabit +90 önekiyle, kalan 10 haneyi yazdıkça 3-3-2-2 gruplayan telefon input'u.
// İki kullanım biçimi destekler:
// - Form action ile (icerik/hizmetler paneli gibi): onNormalizedChange verilmez,
//   normalize edilmiş "+90XXXXXXXXXX" değeri gizli bir input'la (name={name})
//   FormData'ya eklenir — sadece 10 hane tamamlanınca dolar.
// - Controlled (WheelSpinner gibi doğrudan RPC çağıran client bileşenleri):
//   onNormalizedChange verilir, gizli input render edilmez.
export function PhoneInput({
  name = "phone",
  required = true,
  onNormalizedChange,
}: {
  name?: string;
  required?: boolean;
  onNormalizedChange?: (value: string) => void;
}) {
  const [digits, setDigits] = useState("");

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = e.target.value.replace(/\D/g, "").slice(0, 10);
    setDigits(next);
    onNormalizedChange?.(next.length === 10 ? `+90${next}` : "");
  }

  return (
    <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-primary/30">
      <span className="text-muted-foreground">+90</span>
      <input
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        value={formatDigits(digits)}
        onChange={handleChange}
        placeholder="532 123 45 67"
        className="flex-1 bg-transparent outline-none"
        required={required}
        pattern="\d{3} \d{3} \d{2} \d{2}"
        title="10 haneli telefon numarasını girin"
      />
      {!onNormalizedChange && (
        <input type="hidden" name={name} value={digits.length === 10 ? `+90${digits}` : ""} />
      )}
    </div>
  );
}
