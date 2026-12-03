"use client";

import { useState } from "react";
import { upload } from "@vercel/blob/client";

interface BeforeAfterItem {
  before_url: string;
  after_url: string;
  caption?: string;
}

interface Row extends BeforeAfterItem {
  _key: string;
}

// Öncesi/sonrası çiftleri: her satırda iki ayrı görsel yükleme (önce/sonra) +
// opsiyonel açıklama. team-members-field.tsx ile aynı desen — state client'ta
// tutulur, submit'te tek bir gizli input'a JSON olarak serialize edilir.
export function BeforeAfterField({
  name,
  defaultValue,
  salonId,
}: {
  name: string;
  defaultValue?: BeforeAfterItem[];
  salonId: string;
}) {
  const [rows, setRows] = useState<Row[]>(
    (defaultValue ?? []).map((item) => ({ ...item, _key: crypto.randomUUID() })),
  );
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  function addRow() {
    setRows((prev) => [
      ...prev,
      { _key: crypto.randomUUID(), before_url: "", after_url: "", caption: "" },
    ]);
  }

  function removeRow(key: string) {
    setRows((prev) => prev.filter((r) => r._key !== key));
  }

  function updateRow(key: string, patch: Partial<BeforeAfterItem>) {
    setRows((prev) => prev.map((r) => (r._key === key ? { ...r, ...patch } : r)));
  }

  async function handleFileChange(
    key: string,
    field: "before_url" | "after_url",
    e: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingKey(`${key}-${field}`);
    try {
      const blob = await upload(`salons/${salonId}/${crypto.randomUUID()}-${file.name}`, file, {
        access: "public",
        handleUploadUrl: "/api/panel/blob-upload",
      });
      updateRow(key, { [field]: blob.url });
    } finally {
      setUploadingKey(null);
    }
  }

  const serialized = JSON.stringify(
    rows
      .filter((r) => r.before_url && r.after_url)
      .map(({ before_url, after_url, caption }) => ({
        before_url,
        after_url,
        caption: caption || undefined,
      })),
  );

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={serialized} />
      {rows.map((row) => (
        <div key={row._key} className="space-y-2 rounded-md border border-border p-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Önce</label>
              {row.before_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={row.before_url} alt="" className="aspect-square w-full rounded-md object-cover" />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFileChange(row._key, "before_url", e)}
                disabled={uploadingKey === `${row._key}-before_url`}
                className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Sonra</label>
              {row.after_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={row.after_url} alt="" className="aspect-square w-full rounded-md object-cover" />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFileChange(row._key, "after_url", e)}
                disabled={uploadingKey === `${row._key}-after_url`}
                className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs"
              />
            </div>
          </div>
          <input
            type="text"
            placeholder="Açıklama (opsiyonel)"
            value={row.caption ?? ""}
            onChange={(e) => updateRow(row._key, { caption: e.target.value })}
            className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
          />
          <button
            type="button"
            onClick={() => removeRow(row._key)}
            className="rounded-md border border-border px-2 py-1 text-xs text-muted-foreground"
          >
            Kaldır
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={addRow}
        className="rounded-md border border-dashed border-border px-3 py-1.5 text-sm text-muted-foreground"
      >
        + Önce/sonra çifti ekle
      </button>
    </div>
  );
}
