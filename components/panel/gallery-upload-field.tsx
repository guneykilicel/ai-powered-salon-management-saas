"use client";

import { useState } from "react";
import { upload } from "@vercel/blob/client";

// Galeri: satır satır URL metni + çoklu dosya yükleme. Her yüklenen dosyanın
// URL'i mevcut listeye eklenir — sunucu tarafı hâlâ düz "her satıra bir URL"
// metni olarak görür, dosya hiç Server Action'a gitmez.
export function GalleryUploadField({
  name,
  defaultValue,
  salonId,
}: {
  name: string;
  defaultValue?: string;
  salonId: string;
}) {
  const [text, setText] = useState(defaultValue ?? "");
  const [status, setStatus] = useState<"idle" | "uploading" | "error">("idle");

  async function handleFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setStatus("uploading");
    try {
      const urls = await Promise.all(
        files.map((file) =>
          upload(`salons/${salonId}/${crypto.randomUUID()}-${file.name}`, file, {
            access: "public",
            handleUploadUrl: "/api/panel/blob-upload",
          }).then((blob) => blob.url),
        ),
      );
      setText((prev) => [prev, ...urls].filter(Boolean).join("\n"));
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium" htmlFor={name}>
        Görsel URL&apos;leri (her satıra bir tane)
      </label>
      <textarea
        id={name}
        name={name}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
      />
      <div className="flex items-center gap-2">
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={handleFilesChange}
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
    </div>
  );
}
