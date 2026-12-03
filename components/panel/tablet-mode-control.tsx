"use client";

import { useActionState, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { LogOut, Tablet } from "lucide-react";
import { enterTabletMode, leaveTabletMode, type TabletDialogState } from "@/lib/panel/security-actions";
import { Spinner } from "@/components/ui/spinner";

const pinInput =
  "h-14 w-full rounded-xl border border-input bg-card px-4 text-center text-2xl tracking-[0.5em] outline-none placeholder:text-base placeholder:tracking-normal focus:border-primary focus:ring-3 focus:ring-primary/15";

function PinDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-deep/60 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 w-[min(24rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-card p-6 font-body shadow-2xl transition-all data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
          <Dialog.Title className="font-heading text-2xl font-semibold tracking-tight">{title}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted-foreground">{description}</Dialog.Description>
          <div className="mt-5">{children}</div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ErrorText({ state }: { state: TabletDialogState }) {
  return state.error ? (
    <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {state.error}
    </p>
  ) : null;
}

// Üst menüde: tablet modunda değilken "Tablet ekranına geç" (PIN yoksa önce
// oluşturtur), tablet modundayken "Tablet ekranından çık" (sahip PIN'i sorar).
export function TabletModeControl({
  slug,
  tabletMode,
  hasPin,
  buttonClassName,
}: {
  slug: string;
  tabletMode: boolean;
  hasPin: boolean;
  buttonClassName: string;
}) {
  const [open, setOpen] = useState(false);
  // Kontrollü alanlar: React form action'dan sonra kontrolsüz alanları
  // sıfırlıyor — hata alan kullanıcı her şeyi baştan yazmak zorunda kalmasın.
  const [pin, setPin] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [enterState, enterAction, entering] = useActionState(enterTabletMode.bind(null, slug), { error: null });
  const [leaveState, leaveAction, leaving] = useActionState(leaveTabletMode.bind(null, slug), { error: null });

  if (tabletMode) {
    return (
      <>
        <button type="button" onClick={() => setOpen(true)} className={buttonClassName}>
          <LogOut className="size-4" />
          <span className="hidden sm:inline">Tablet ekranından çık</span>
        </button>
        <PinDialog
          open={open}
          onOpenChange={setOpen}
          title="Tablet ekranından çık"
          description="Salon sahibinin PIN'ini girin. Çıkınca bu cihazda panelin tamamı açılır."
        >
          <form action={leaveAction} className="space-y-3">
            <input
              name="pin"
              type="password"
              inputMode="numeric"
              pattern="[0-9]{4,6}"
              maxLength={6}
              required
              autoFocus
              autoComplete="off"
              aria-label="Sahip PIN'i"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
              className={pinInput}
            />
            <ErrorText state={leaveState} />
            <button
              type="submit"
              disabled={leaving}
              className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary font-medium text-primary-foreground disabled:opacity-60"
            >
              {leaving ? <Spinner /> : null}
              {leaving ? "Kontrol ediliyor…" : "Çık"}
            </button>
          </form>
        </PinDialog>
      </>
    );
  }

  // PIN varsa doğrudan geçer; yoksa pencerede oluşturulur.
  if (hasPin) {
    return (
      <form action={enterAction}>
        <button type="submit" disabled={entering} className={buttonClassName}>
          {entering ? <Spinner className="size-4" /> : <Tablet className="size-4" />}
          <span className="hidden sm:inline">{entering ? "Geçiliyor…" : "Tablet ekranına geç"}</span>
        </button>
      </form>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClassName}>
        <Tablet className="size-4" />
        <span className="hidden sm:inline">Tablet ekranına geç</span>
      </button>
      <PinDialog
        open={open}
        onOpenChange={setOpen}
        title="Önce bir PIN oluşturun"
        description="Tablet ekranından çıkmak ve yönetime girmek için bu PIN istenecek. Yönetim → Güvenlik'teki sahip PIN'iyle aynıdır."
      >
        <form action={enterAction} className="space-y-3">
          <input
            name="pin"
            type="password"
            inputMode="numeric"
            pattern="[0-9]{4,6}"
            maxLength={6}
            required
            autoFocus
            autoComplete="new-password"
            aria-label="Yeni PIN"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Yeni PIN"
            className={pinInput}
          />
          <input
            name="pin_confirm"
            type="password"
            inputMode="numeric"
            pattern="[0-9]{4,6}"
            maxLength={6}
            required
            autoComplete="new-password"
            aria-label="PIN tekrar"
            value={pinConfirm}
            onChange={(e) => setPinConfirm(e.target.value)}
            placeholder="PIN tekrar"
            className={pinInput}
          />
          <ErrorText state={enterState} />
          <button
            type="submit"
            disabled={entering}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary font-medium text-primary-foreground disabled:opacity-60"
          >
            {entering ? <Spinner /> : null}
            {entering ? "Kaydediliyor…" : "PIN'i kaydet ve tablet ekranına geç"}
          </button>
        </form>
      </PinDialog>
    </>
  );
}
