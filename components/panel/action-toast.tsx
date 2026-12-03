"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "@/lib/toast";

// Bir server action ?saved=1 veya ?error=... ile redirect ettiğinde ilgili
// toast'ı tetikler, sonra URL'den parametreyi temizler — sayfa yenilendiğinde
// bildirim tekrar görünmesin diye. errorMessage, sayfanın kendi hata koduna
// göre çözdüğü Türkçe metindir.
export function ActionToast({
  savedMessage = "Kaydedildi",
  errorMessage,
}: {
  savedMessage?: string;
  errorMessage?: string | null;
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const saved = searchParams.get("saved") === "1";

  useEffect(() => {
    if (saved) {
      toast.success(savedMessage);
      router.replace(pathname);
    } else if (errorMessage) {
      toast.error(errorMessage);
      router.replace(pathname);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved, errorMessage, pathname, router]);

  return null;
}
