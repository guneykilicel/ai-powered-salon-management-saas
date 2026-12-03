"use client";

import { Toast } from "@base-ui/react/toast";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { toastManager } from "@/lib/toast";
import { cn } from "@/lib/utils";

const ICONS: Record<string, typeof Info> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

function ToastList() {
  const { toasts } = Toast.useToastManager();
  return (
    <>
      {toasts.map((t) => {
        const Icon = ICONS[t.type ?? "info"] ?? Info;
        return (
          <Toast.Root
            key={t.id}
            toast={t}
            className={cn(
              "relative flex w-[min(22rem,calc(100vw-2rem))] items-start gap-3 rounded-xl border bg-card p-4 pr-9 shadow-lg transition-all",
              "data-starting-style:translate-y-2 data-starting-style:opacity-0",
              "data-ending-style:translate-y-1 data-ending-style:opacity-0",
              t.type === "error" && "border-destructive/30",
              t.type === "success" && "border-primary/30",
              !t.type || t.type === "info" ? "border-border" : "",
            )}
          >
            <Icon
              className={cn(
                "mt-0.5 size-5 shrink-0",
                t.type === "error" && "text-destructive",
                t.type === "success" && "text-primary",
                (!t.type || t.type === "info") && "text-muted-foreground",
              )}
            />
            <Toast.Content className="min-w-0 flex-1 space-y-0.5">
              {t.title ? <Toast.Title className="text-sm font-medium">{t.title}</Toast.Title> : null}
              {t.description ? (
                <Toast.Description className="text-sm text-muted-foreground">{t.description}</Toast.Description>
              ) : null}
            </Toast.Content>
            <Toast.Close
              aria-label="Kapat"
              className="absolute right-2 top-2 cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </Toast.Close>
          </Toast.Root>
        );
      })}
    </>
  );
}

// Sağ altta sabit, uygulama genelinde paylaşılan bildirim yığını. Kök layout'a
// bir kez eklenir; her yerden lib/toast.ts'teki `toast` yardımcısıyla kullanılır.
export function Toaster() {
  return (
    <Toast.Provider toastManager={toastManager}>
      <Toast.Portal>
        <Toast.Viewport className="fixed bottom-4 right-4 z-[100] flex w-[min(22rem,calc(100vw-2rem))] flex-col-reverse gap-2 outline-none">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}
