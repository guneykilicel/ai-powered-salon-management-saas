"use client";

import { useState } from "react";
import { upload } from "@vercel/blob/client";

interface TeamMember {
  name: string;
  role?: string;
  image_url?: string;
}

interface Row extends TeamMember {
  _key: string;
}

// Ekip üyeleri: her satırda ad/unvan + tek görsel yükleme. Diğer alanların
// aksine bu bir dizi obje olduğundan tek bir "isim satırı" metniyle temsil
// edilemiyor — state client'ta tutulup submit'te tek bir gizli input'a JSON
// olarak serialize ediliyor (bkz. lib/panel/actions.ts team_json parse'ı).
export function TeamMembersField({
  name,
  defaultValue,
  salonId,
}: {
  name: string;
  defaultValue?: TeamMember[];
  salonId: string;
}) {
  const [rows, setRows] = useState<Row[]>(
    (defaultValue ?? []).map((item) => ({ ...item, _key: crypto.randomUUID() })),
  );
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  function addRow() {
    setRows((prev) => [...prev, { _key: crypto.randomUUID(), name: "", role: "", image_url: "" }]);
  }

  function removeRow(key: string) {
    setRows((prev) => prev.filter((r) => r._key !== key));
  }

  function updateRow(key: string, patch: Partial<TeamMember>) {
    setRows((prev) => prev.map((r) => (r._key === key ? { ...r, ...patch } : r)));
  }

  async function handleFileChange(key: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingKey(key);
    try {
      const blob = await upload(`salons/${salonId}/${crypto.randomUUID()}-${file.name}`, file, {
        access: "public",
        handleUploadUrl: "/api/panel/blob-upload",
      });
      updateRow(key, { image_url: blob.url });
    } finally {
      setUploadingKey(null);
    }
  }

  const serialized = JSON.stringify(
    rows
      .filter((r) => r.name.trim())
      .map(({ name, role, image_url }) => ({
        name,
        role: role || undefined,
        image_url: image_url || undefined,
      })),
  );

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={serialized} />
      {rows.map((row) => (
        <div key={row._key} className="flex items-start gap-3 rounded-md border border-border p-3">
          {row.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.image_url} alt="" className="size-14 shrink-0 rounded-md object-cover" />
          )}
          <div className="flex-1 space-y-2">
            <input
              type="text"
              placeholder="Ad"
              value={row.name}
              onChange={(e) => updateRow(row._key, { name: e.target.value })}
              className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
            />
            <input
              type="text"
              placeholder="Unvan (opsiyonel, örn. Usta Berber)"
              value={row.role ?? ""}
              onChange={(e) => updateRow(row._key, { role: e.target.value })}
              className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(row._key, e)}
              disabled={uploadingKey === row._key}
              className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
            />
            {uploadingKey === row._key && (
              <span className="text-xs text-muted-foreground">Yükleniyor…</span>
            )}
          </div>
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
        + Ekip üyesi ekle
      </button>
    </div>
  );
}
