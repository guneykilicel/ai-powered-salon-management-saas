"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

// Çevresindeki <form action={...}> gönderilirken otomatik olarak
// yükleniyor göstergesi (spinner) gösteren ve kendini kilitleyen
// düz <button type="submit"> yerine kullanılır. İçerik, hangi iç
// düzende olursa olsun (flex-col, grid, ikon+metin) bozulmasın diye
// gizlenip üstüne spinner bindiriliyor; buton boyutu sabit kalır.
export function SubmitButton({ children, className, disabled, ...props }: ComponentProps<"button">) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={disabled || pending} className={cn("relative", className)} {...props}>
      <span className={cn("contents", pending && "invisible")}>{children}</span>
      {pending ? (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner />
        </span>
      ) : null}
    </button>
  );
}
