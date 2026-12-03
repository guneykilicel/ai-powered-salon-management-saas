"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ShieldCheck, X } from "lucide-react";
import { approveAction, rejectAction } from "@/lib/ai/actions";
import { formatTL } from "@/lib/money";
import { Spinner } from "@/components/ui/spinner";

export type Proposal = { id: string; summary: string; amountTry: number | null };

// AI'nın önerdiği reklam işlemi. Hiçbir şey salon sahibi "Onayla"ya basmadan
// Meta'da değişmez; sunucu onay anında girdiyi yeniden doğrular.
export function ProposalCard({ slug, proposal }: { slug: string; proposal: Proposal }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState<{ ok: boolean; text: string } | null>(null);

  const decide = (approve: boolean) =>
    startTransition(async () => {
      const result = approve ? await approveAction(slug, proposal.id) : await rejectAction(slug, proposal.id);
      setDone(
        result.ok
          ? { ok: true, text: result.status === "executed" ? "Onaylandı ve uygulandı." : "Reddedildi, hiçbir şey değişmedi." }
          : { ok: false, text: result.message },
      );
      router.refresh();
    });

  return (
    <div className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
      <div className="flex items-center gap-2 font-medium">
        <ShieldCheck className="size-4" /> Onayınız gerekiyor
      </div>
      <p className="leading-relaxed">{proposal.summary}</p>
      {proposal.amountTry ? (
        <p className="text-xs">Günlük bütçe etkisi: <b>{formatTL(proposal.amountTry)}</b></p>
      ) : null}
      {done ? (
        <p className={done.ok ? "font-medium text-green-800" : "font-medium text-destructive"}>{done.text}</p>
      ) : (
        <div className="flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => decide(true)}
            className="flex cursor-pointer items-center gap-1.5 rounded-full bg-deep px-4 py-1.5 font-medium text-cream disabled:opacity-50"
          >
            {pending ? <Spinner /> : <Check className="size-4" />} Onayla
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => decide(false)}
            className="flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-400 px-4 py-1.5 font-medium disabled:opacity-50"
          >
            <X className="size-4" /> Reddet
          </button>
        </div>
      )}
    </div>
  );
}
