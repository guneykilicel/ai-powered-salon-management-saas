"use client";

import { useState } from "react";
import { upload } from "@vercel/blob/client";

// Tek görsel alanı: URL metin kutusu + dosya yükleme bir arada. Dosya
// seçildiğinde tarayıcıdan doğrudan Vercel Blob'a yüklenir (Server Action'ın
// body limitini hiç görmeden) ve sonuç URL'i aynı metin kutusuna yazılır —
// forma normal bir metin alanı gibi katılır, sunucu tarafında dosya işleme
// gerekmez.
export function ImageUploadField({
  name,
  label,
  defaultValue,
  salonId,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  salonId: string;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [status, setStatus] = useState<"idle" | "uploading" | "error">("idle");

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setStatus("uploading");
    try {
      const blob = await upload(`salons/${salonId}/${crypto.randomUUID()}-${file.name}`, file, {
        access: "public",
        handleUploadUrl: "/api/panel/blob-upload",
      });
      setUrl(blob.url);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium" htmlFor={name}>
        {label}
      </label>
      <input
        id={name}
        name={name}
        type="text"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
      />
      <div className="flex items-center gap-2">
        <input
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          disabled={status === "uploading"}
          className="flex-1 rounded-md border border-border bg-background px-3 py-1.5 text-sm"
        />
        {status === "uploading" && (
          <span className="text-xs text-muted-foreground">Yükleniyor…</span>
        )}
      </div>
      {status === "error" && (
        <p className="text-xs text-destructive">Yükleme başarısız, tekrar deneyin.</p>
      )}
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-16 w-16 rounded-md object-cover" />
      )}
    </div>
  );
}
