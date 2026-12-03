"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { joinSalonAsCustomer } from "@/lib/customer/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { WheelMark } from "@/components/ui/wheel-mark";
import { KartelaFan, KartelaStripe } from "@/components/brand/kartela";
import { cn } from "@/lib/utils";

export function AuthForm({
  title,
  redirectTo,
  showGoogleOAuth = false,
  salonSlugForCustomerJoin,
  initialMode = "giris",
  authCallbackNextPath,
  variant = "platform",
}: {
  title: string;
  redirectTo: string;
  showGoogleOAuth?: boolean;
  salonSlugForCustomerJoin?: string;
  initialMode?: "giris" | "kayit";
  // Kök domainde (tenant'sız) çalışan akışlar için: e-posta onayı veya
  // Google OAuth ile /auth/callback'e düşünce hangi sayfaya yönlendirileceğini
  // belirtir (örn. self-servis salon kaydında /salon-olustur). Verilmezse
  // callback route'un kendi varsayılan davranışı değişmeden çalışır.
  authCallbackNextPath?: string;
  // "platform": salon paneli / platform girişleri — kartela yelpazeli bölünmüş
  // ekran. "plain": salon sitesindeki müşteri girişi — platform markası yok.
  variant?: "platform" | "plain";
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"giris" | "kayit">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  // Giriş başarılı olduktan sonra hedef sayfa (özellikle ilk açılışta)
  // yüklenene kadar buton "bekleyin" durumunda kalsın — aksi halde buton
  // hemen eski haline dönüyor ve kullanıcı girişin olmadığını sanıp tekrar
  // basıyordu.
  const [isNavigating, startNavigation] = useTransition();
  const busy = loading || isNavigating;

  function navigate(to: string) {
    startNavigation(() => router.push(to));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    const supabase = createClient();

    if (mode === "giris") {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        setLoading(false);
        setError(error.message);
        return;
      }
      if (data.session && salonSlugForCustomerJoin) {
        await joinSalonAsCustomer(salonSlugForCustomerJoin);
      }
      navigate(redirectTo);
      setLoading(false);
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: authCallbackNextPath
          ? {
              emailRedirectTo: `${window.location.origin}/auth/callback${authCallbackNextPath}`,
            }
          : undefined,
      });
      setLoading(false);
      if (error) {
        setError(error.message);
        return;
      }
      if (data.session) {
        if (salonSlugForCustomerJoin) {
          await joinSalonAsCustomer(salonSlugForCustomerJoin);
        }
        navigate(redirectTo);
        return;
      }
      setInfo(
        "Hesap oluşturuldu. E-postanızı onayladıktan sonra giriş yapabilirsiniz.",
      );
    }
  }

  async function handleGoogle() {
    setError(null);
    const supabase = createClient();
    const redirectTo = authCallbackNextPath
      ? `${window.location.origin}/auth/callback${authCallbackNextPath}`
      : `${window.location.origin}/auth/callback`;
    await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
  }

  const form = (
    <div className="w-full max-w-sm space-y-8">
        <div className={cn("space-y-1", variant === "plain" && "text-center")}>
          {variant === "plain" ? <WheelMark className="mx-auto mb-3 size-9 text-primary" /> : null}
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="text-muted-foreground">
            {mode === "giris" ? "E-posta ve şifrenizle giriş yapın." : "Birkaç bilgiyle hesabınızı oluşturun."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="email">
              E-posta
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-12 rounded-xl border border-input bg-card px-4 text-base outline-none transition-colors focus:border-primary focus:ring-3 focus:ring-primary/15"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="password">
              Şifre
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-12 rounded-xl border border-input bg-card px-4 text-base outline-none transition-colors focus:border-primary focus:ring-3 focus:ring-primary/15"
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
          {info && <p className="text-sm text-muted-foreground">{info}</p>}

          <Button type="submit" className="h-12 w-full gap-2 rounded-xl text-base" size="lg" disabled={busy}>
            {busy ? <Spinner /> : null}
            {isNavigating
              ? "Giriş yapılıyor…"
              : loading
              ? "Bekleyin…"
              : mode === "giris"
                ? "Giriş yap"
                : "Hesap oluştur"}
          </Button>
        </form>

        {showGoogleOAuth && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <div className="h-px flex-1 bg-border" />
              veya
              <div className="h-px flex-1 bg-border" />
            </div>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-12 w-full gap-2.5 rounded-xl text-base"
              onClick={handleGoogle}
            >
              <GoogleIcon className="size-4" />
              Google ile devam et
            </Button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setMode(mode === "giris" ? "kayit" : "giris")}
          className={cn(
            "w-full text-center text-sm text-muted-foreground underline underline-offset-4",
            "hover:text-foreground",
          )}
        >
          {mode === "giris"
            ? "Hesabınız yok mu? Kayıt olun"
            : "Zaten hesabınız var mı? Giriş yapın"}
        </button>
    </div>
  );

  if (variant === "plain") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-background px-4 py-16 font-body">
        <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-[0_12px_32px_-18px_rgba(29,22,34,0.25)]">
          {form}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col bg-background font-body lg:flex-row">
      <KartelaStripe className="lg:hidden" />
      <aside className="relative hidden overflow-hidden bg-deep text-cream lg:flex lg:w-[46%] lg:flex-col lg:justify-between lg:p-12">
        <span className="font-heading text-lg font-semibold tracking-tight">Kuaför App</span>
        <KartelaFan size="md" className="my-10" />
        <p className="max-w-sm font-heading text-2xl font-medium leading-snug">
          Randevu defteri, kasa ve salonunuzun sitesi aynı yerde.
        </p>
      </aside>
      <main className="flex flex-1 items-center justify-center px-6 py-14 sm:px-10">{form}</main>
    </div>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.47c-.28 1.5-1.13 2.77-2.4 3.62v3h3.89c2.28-2.1 3.56-5.19 3.56-8.81z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.92l-3.89-3c-1.08.72-2.46 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.94H1.28v3.1C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.57.39-2.29v-3.1H1.28A11.98 11.98 0 0 0 0 12c0 1.93.46 3.76 1.28 5.39z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.35.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.28 6.61l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77z"
      />
    </svg>
  );
}
