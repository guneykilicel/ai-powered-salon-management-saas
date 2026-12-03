"use client";

import { useState } from "react";
import { Banknote, CreditCard, Landmark } from "lucide-react";
import { formatTL, parseMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { SubmitButton } from "@/components/ui/submit-button";

type Method = "cash" | "card" | "transfer";
const METHODS: { key: Method; label: string; icon: typeof Banknote }[] = [
  { key: "cash", label: "Nakit", icon: Banknote },
  { key: "card", label: "Kart", icon: CreditCard },
  { key: "transfer", label: "Havale", icon: Landmark },
];

// Kasa ödeme formu: alınan tutar (varsayılan çalışan toplamı; indirimde
// düşürülür) + tek yöntem ya da parçalı ödeme. Asıl doğrulama sunucuda.
export function PaymentForm({
  action,
  staffTotal,
}: {
  action: (formData: FormData) => void;
  staffTotal: number;
}) {
  const [paid, setPaid] = useState(String(staffTotal));
  const [method, setMethod] = useState<Method>("cash");
  const [split, setSplit] = useState(false);
  const [parts, setParts] = useState<Record<Method, string>>({ cash: "", card: "", transfer: "" });

  const paidNum = parseMoney(paid) ?? 0;
  const discount = Math.round((staffTotal - paidNum) * 100) / 100;
  const partsSum = METHODS.reduce((s, m) => s + (parseMoney(parts[m.key]) ?? 0), 0);
  const splitOk = !split || Math.round(partsSum * 100) === Math.round(paidNum * 100);
  const amountFor = (m: Method) => (split ? parts[m] : m === method ? String(paidNum) : "");

  return (
    <form action={action} className="space-y-5">
      <label className="block space-y-2">
        <span className="text-sm font-medium">Alınan tutar</span>
        <input
          name="paid_total"
          value={paid}
          onChange={(e) => setPaid(e.target.value)}
          inputMode="decimal"
          required
          className="h-16 w-full rounded-xl border border-border bg-background px-4 text-3xl font-semibold"
        />
        {discount > 0 ? (
          <span className="block text-sm font-medium text-primary">Kasa indirimi: {formatTL(discount)}</span>
        ) : discount < 0 ? (
          <span className="block text-sm text-muted-foreground">Toplamdan {formatTL(-discount)} fazla</span>
        ) : null}
      </label>

      {!split ? (
        <div className="grid grid-cols-3 gap-2">
          {METHODS.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMethod(m.key)}
              className={cn(
                "flex h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border text-sm font-medium transition-colors",
                method === m.key ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card text-muted-foreground",
              )}
            >
              <m.icon className="size-5" />
              {m.label}
            </button>
          ))}
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-3">
          {METHODS.map((m) => (
            <label key={m.key} className="space-y-1 text-sm">
              <span className="flex items-center gap-1.5 font-medium">
                <m.icon className="size-4" /> {m.label}
              </span>
              <input
                value={parts[m.key]}
                onChange={(e) => setParts({ ...parts, [m.key]: e.target.value })}
                inputMode="decimal"
                placeholder="0"
                className="h-12 w-full rounded-xl border border-border bg-background px-3 text-lg"
              />
            </label>
          ))}
          <p className={cn("text-sm sm:col-span-3", splitOk ? "text-muted-foreground" : "text-destructive")}>
            Parçaların toplamı: {formatTL(partsSum)} / {formatTL(paidNum)}
          </p>
        </div>
      )}

      {METHODS.map((m) => (
        <input key={m.key} type="hidden" name={`pay_${m.key}`} value={amountFor(m.key)} />
      ))}

      <button
        type="button"
        onClick={() => setSplit(!split)}
        className="cursor-pointer text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        {split ? "Tek yöntemle öde" : "Parçalı ödeme (ör. yarısı nakit, yarısı kart)"}
      </button>

      <SubmitButton
        disabled={!splitOk || paid.trim() === ""}
        className="h-16 w-full cursor-pointer rounded-xl bg-primary text-xl font-semibold text-primary-foreground disabled:opacity-50"
      >
        İşlem tamamlandı
      </SubmitButton>
    </form>
  );
}
