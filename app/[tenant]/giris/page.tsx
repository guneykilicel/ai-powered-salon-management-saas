import { AuthForm } from "@/components/auth-form";

export default async function CustomerGirisPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  return (
    <AuthForm
      title="Hesabım"
      redirectTo="/hesabim"
      showGoogleOAuth
      salonSlugForCustomerJoin={tenant}
      variant="plain"
      initialMode="giris"
    />
  );
}
