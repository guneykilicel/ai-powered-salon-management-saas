import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getPanelSalon } from "@/lib/panel/salon";
import { addExpense, addMissingSalaries, deleteExpense, updateExpense } from "@/lib/panel/expense-actions";
import { EXPENSE_CATEGORIES, loadMonthExpenses } from "@/lib/reports/expenses";
import { isValidMonth } from "@/lib/reports/revenue";
import { formatTL } from "@/lib/money";
import { localDay } from "@/lib/time";
import { MonthNav } from "@/components/panel/month-nav";
import { SubmitButton } from "@/components/ui/submit-button";

const input = "h-10 rounded-lg border border-border bg-background px-3 text-sm";

export default async function GiderlerPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ ay?: string }>;
}) {
  const { tenant } = await params;
  const { ay } = await searchParams;
  const salon = await getPanelSalon(tenant);
  const supabase = await createClient();
  const current = localDay(new Date(), salon.timezone).slice(0, 7);
  const month = isValidMonth(ay) && ay <= current ? ay : current;

  const { expenses, total } = await loadMonthExpenses(supabase, salon.id, month, month === current);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthNav basePath="/panel/yonetim/giderler" month={month} current={current} />
        <p className="text-lg">
          Toplam gider: <strong>{formatTL(total)}</strong>
        </p>
      </div>
      <p className="max-w-3xl text-sm text-muted-foreground">
        Ay ilk açıldığında &quot;her ay&quot; işaretli giderler önceki aydan, maaşlar
        Çalışanlar&apos;daki tutarlardan otomatik gelir. Tutarları bu aya göre
        düzeltebilirsiniz; değişiklik sadece bu ayı etkiler.
      </p>

      {EXPENSE_CATEGORIES.map((cat) => {
        const rows = expenses.filter((e) => e.category === cat.key);
        if (!rows.length) return null;
        const sub = rows.reduce((s, e) => s + e.amount, 0);
        return (
          <section key={cat.key} className="space-y-2">
            <h2 className="flex items-baseline justify-between border-b border-border pb-1 font-medium">
              {cat.label}
              <span className="text-sm text-muted-foreground">{formatTL(sub)}</span>
            </h2>
            {rows.map((e) => (
              <div key={e.id} className="flex flex-wrap items-center gap-2">
                <form action={updateExpense.bind(null, tenant, e.id)} className="flex flex-1 flex-wrap items-center gap-2">
                  <input name="label" defaultValue={e.label} aria-label="Açıklama" className={`${input} min-w-40 flex-1`} />
                  <input
                    name="amount"
                    defaultValue={e.amount}
                    inputMode="decimal"
                    aria-label="Tutar"
                    className={`${input} w-32 text-right`}
                  />
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <input type="checkbox" name="is_recurring" defaultChecked={e.is_recurring} className="accent-primary" />
                    her ay
                  </label>
                  <SubmitButton className="h-10 cursor-pointer rounded-lg border border-border px-3 text-sm font-medium">
                    Kaydet
                  </SubmitButton>
                </form>
                <form action={deleteExpense.bind(null, tenant, e.id)}>
                  <SubmitButton aria-label="Sil" className="flex size-10 cursor-pointer items-center justify-center rounded-lg text-destructive hover:bg-destructive/10">
                    <Trash2 className="size-4" />
                  </SubmitButton>
                </form>
              </div>
            ))}
          </section>
        );
      })}

      {!expenses.length ? <p className="text-muted-foreground">Bu ay için henüz gider girilmedi.</p> : null}

      <form action={addMissingSalaries.bind(null, tenant, month)}>
        <SubmitButton className="cursor-pointer text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
          Eksik çalışan maaşlarını bu aya ekle
        </SubmitButton>
      </form>

      <form
        action={addExpense.bind(null, tenant, month)}
        className="flex flex-wrap items-end gap-2 rounded-xl border border-dashed border-border p-4"
      >
        <label className="space-y-1 text-sm">
          <span className="font-medium">Kategori</span>
          <select name="category" className={`${input} block`} defaultValue="kira">
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex-1 space-y-1 text-sm">
          <span className="font-medium">Açıklama</span>
          <input name="label" placeholder="ör. Dükkan kirası" className={`${input} block w-full min-w-40`} />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Tutar (₺)</span>
          <input name="amount" required inputMode="decimal" className={`${input} block w-32`} />
        </label>
        <label className="flex h-10 items-center gap-1.5 text-sm">
          <input type="checkbox" name="is_recurring" defaultChecked className="accent-primary" />
          Her ay
        </label>
        <SubmitButton className="h-10 cursor-pointer rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">
          Gider ekle
        </SubmitButton>
      </form>
    </div>
  );
}
