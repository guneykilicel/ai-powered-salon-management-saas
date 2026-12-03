import { AuthForm } from "@/components/auth-form";

export default function PanelGirisPage() {
  return (
    <AuthForm
      title="Salon paneli"
      redirectTo="/panel"
      showGoogleOAuth
      authCallbackNextPath="/panel"
    />
  );
}
