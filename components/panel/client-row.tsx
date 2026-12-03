"use client";

import { useState } from "react";
import { updateClient } from "@/lib/panel/client-actions";
import { openVisitForClient } from "@/lib/panel/pos-actions";
import { formatTL } from "@/lib/money";
import { formatTrPhone } from "@/lib/phone";
import { SubmitButton } from "@/components/ui/submit-button";
import { toast } from "@/lib/toast";

const inputClass = "h-10 rounded-lg border border-border bg-background px-3 text-sm";

export function ClientRow({
  tenant,
  client,
  lastVisitLabel,
}: {
  tenant: string;
  client: { id: string; full_name: string; phone: string | null; note: string | null; visitCount: number; spent: number };
  lastVisitLabel: string;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <tr>
        <td colSpan={6} className="p-3">
          <form
            action={async (formData) => {
              await updateClient(tenant, client.id, formData);
              toast.success("Müşteri güncellendi");
              setEditing(false);
            }}
            className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]"
          >
            <input name="full_name" required defaultValue={client.full_name} placeholder="Ad Soyad" className={inputClass} />
            <input name="phone" type="tel" defaultValue={client.phone ?? ""} placeholder="Telefon" className={inputClass} />
            <input name="note" defaultValue={client.note ?? ""} placeholder="Not" className={inputClass} />
            <div className="flex gap-2">
              <SubmitButton className="h-10 cursor-pointer rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">
                Kaydet
              </SubmitButton>
              <button type="button" onClick={() => setEditing(false)} className="h-10 cursor-pointer rounded-lg border border-border px-4 text-sm">
                Vazgeç
              </button>
            </div>
          </form>
        </td>
      </tr>
    );
  }

  return (
    <tr>
      <td className="p-3 font-medium">{client.full_name}</td>
      <td className="p-3 text-muted-foreground">{formatTrPhone(client.phone)}</td>
      <td className="p-3 text-right">{client.visitCount}</td>
      <td className="p-3 text-right">{formatTL(client.spent)}</td>
      <td className="p-3 text-muted-foreground">{lastVisitLabel}</td>
      <td className="p-3 text-right">
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="cursor-pointer rounded-lg border border-border px-3 py-1.5 text-sm font-medium"
          >
            Düzenle
          </button>
          <form action={openVisitForClient.bind(null, tenant, client.id)}>
            <SubmitButton className="cursor-pointer rounded-lg border border-border px-3 py-1.5 text-sm font-medium">
              Adisyon aç
            </SubmitButton>
          </form>
        </div>
      </td>
    </tr>
  );
}
