"use client";

import { Dialog } from "@base-ui/react/dialog";
import { WheelSpinner } from "@/components/wheel/wheel-spinner";
import type { TemplateWheelPrize } from "@/lib/templates/types";

export function WheelDialog({
  salonId,
  prizes,
  open,
  onOpenChange,
}: {
  salonId: string;
  prizes: TemplateWheelPrize[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (prizes.length === 0) return null;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/60 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[min(24rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl transition-all data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
          <div className="mb-4 flex items-center justify-between">
            <Dialog.Title className="text-lg font-bold text-zinc-900">
              Şansını Dene
            </Dialog.Title>
            <Dialog.Close
              aria-label="Kapat"
              className="rounded-full p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600"
            >
              ✕
            </Dialog.Close>
          </div>
          <WheelSpinner salonId={salonId} prizes={prizes} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
