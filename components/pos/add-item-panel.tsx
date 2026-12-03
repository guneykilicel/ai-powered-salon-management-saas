"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { addVisitItem } from "@/lib/panel/pos-actions";
import { formatTL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/lib/toast";

type Service = { id: string; name: string; default_price: number | null };
type Employee = { id: string; full_name: string; color: string; has_pin: boolean };

const tile =
  "flex min-h-16 cursor-pointer flex-col items-center justify-center rounded-xl border border-border bg-card px-3 py-3 text-center text-base font-medium transition-colors hover:border-primary/50 active:scale-[0.98]";

// Tablet için 3 adımlı işlem ekleme: işlem → çalışan → fiyat.
export function AddItemPanel({
  slug,
  visitId,
  services,
  employees,
}: {
  slug: string;
  visitId: string;
  services: Service[];
  employees: Employee[];
}) {
  const [service, setService] = useState<Service | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [price, setPrice] = useState("");
  const [pin, setPin] = useState("");
  const [added, setAdded] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // Tek çalışan varsa çalışan adımı atlanır.
  const onlyEmployee = employees.length === 1 ? employees[0] : null;

  function reset() {
    setService(null);
    setEmployee(null);
    setPrice("");
    setPin("");
  }

  function pickService(s: Service) {
    setAdded(null);
    setService(s);
    setPrice("");
    if (onlyEmployee) setEmployee(onlyEmployee);
  }

  function submit(finalPrice: string) {
    if (!service || !employee) return;
    startTransition(async () => {
      const result = await addVisitItem(slug, visitId, {
        serviceId: service.id,
        employeeId: employee.id,
        price: finalPrice,
        pin: employee.has_pin ? pin : undefined,
      });
      // await sonrası güncellemeler ayrı bir transition'da: liste yenilemesi
      // (router.refresh) ile "eklendi" mesajı aynı anda ekrana gelsin —
      // aksi halde mesaj görünüp liste bir an eski kalıyordu.
      startTransition(() => {
        if (result.ok) {
          router.refresh();
          setAdded(`${service.name} eklendi`);
          reset();
        } else {
          toast.error(result.error);
        }
      });
    });
  }

  if (employees.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">
        İşlem girebilmek için önce Yönetim → Çalışanlar&apos;dan çalışan ekleyin.
      </p>
    );
  }

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-secondary/30 p-4">
      <div className="flex items-center gap-2">
        {service ? (
          <button
            type="button"
            onClick={() => (employee && !onlyEmployee ? setEmployee(null) : reset())}
            className="flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Geri
          </button>
        ) : null}
        <h2 className="font-heading text-lg font-medium">
          {!service
            ? "İşlem ekle"
            : !employee
              ? `${service.name} — kim yaptı?`
              : `${service.name} · ${employee.full_name} — fiyat`}
        </h2>
        {added ? (
          <span className="ml-auto flex items-center gap-1 text-sm font-medium text-primary">
            <Check className="size-4" /> {added}
          </span>
        ) : null}
      </div>

      {!service ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {services.map((s) => (
            <button key={s.id} type="button" onClick={() => pickService(s)} className={tile}>
              {s.name}
              {s.default_price !== null ? (
                <span className="mt-0.5 text-xs font-normal text-muted-foreground">
                  {formatTL(s.default_price)}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      ) : !employee ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {employees.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => setEmployee(e)}
              className={tile}
              style={{ borderLeft: `5px solid ${e.color}` }}
            >
              {e.full_name}
            </button>
          ))}
        </div>
      ) : (
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            submit(price);
          }}
          className="space-y-3"
        >
          {service.default_price !== null ? (
            <button
              type="button"
              disabled={isPending || (employee.has_pin && !pin)}
              onClick={() => submit(String(service.default_price))}
              className={cn(tile, "w-full flex-row gap-2 border-primary/40 text-lg disabled:opacity-50")}
            >
              {isPending ? <Spinner /> : null}
              Sistem fiyatı: {formatTL(service.default_price)}
            </button>
          ) : null}

          <div className="flex gap-2">
            <input
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              inputMode="decimal"
              placeholder={service.default_price !== null ? "veya başka fiyat yazın" : "Fiyat (₺)"}
              autoFocus={service.default_price === null}
              className="h-14 min-w-0 flex-1 rounded-xl border border-border bg-background px-4 text-lg"
            />
            <button
              type="submit"
              disabled={isPending || !price || (employee.has_pin && !pin)}
              className="flex h-14 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-6 text-lg font-medium text-primary-foreground disabled:opacity-50"
            >
              {isPending ? <Spinner /> : null}
              {isPending ? null : "Ekle"}
            </button>
          </div>

          {employee.has_pin ? (
            <input
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              type="password"
              inputMode="numeric"
              maxLength={6}
              placeholder={`${employee.full_name} PIN'i`}
              className="h-12 w-full rounded-xl border border-border bg-background px-4 text-center text-lg tracking-[0.4em]"
            />
          ) : null}
        </form>
      )}
    </div>
  );
}
