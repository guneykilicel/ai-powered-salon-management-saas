"use client";

import { useEffect, useState } from "react";
import { hasSpunToday } from "@/components/wheel/wheel-storage";

// Çark, site açıldığında henüz bugün çevrilmemişse otomatik dialog olarak
// açılır (döndürme hakkı olmayan ziyaretçiyi rahatsız etmemek için bugün
// zaten çevrilmişse otomatik açılmaz) — navbar'daki tetikleyici ise durumdan
// bağımsız her zaman açabilir (o zaman geri sayım gösterilir).
export function useWheelDialog(salonId: string) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!hasSpunToday(salonId)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(true);
    }
  }, [salonId]);

  return { open, setOpen };
}
