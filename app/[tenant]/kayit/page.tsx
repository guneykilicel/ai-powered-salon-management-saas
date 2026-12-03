import { AuthForm } from "@/components/auth-form";

export default async function CustomerKayitPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  return (
    <AuthForm
      title="Hesap Oluştur"
      redirectTo="/hesabim"
      showGoogleOAuth
      salonSlugForCustomerJoin={tenant}
      variant="plain"
      initialMode="kayit"
    />
  );
}
