import { AuthForm } from "@/components/auth-form";

export default async function KaydolPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode } = await searchParams;

  return (
    <AuthForm
      title="Salonunuzu oluşturun"
      redirectTo="/salon-olustur"
      initialMode={mode === "giris" ? "giris" : "kayit"}
      authCallbackNextPath="/salon-olustur"
      showGoogleOAuth
    />
  );
}
