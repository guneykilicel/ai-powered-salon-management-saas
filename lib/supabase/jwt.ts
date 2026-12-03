// Custom Access Token Hook, is_platform_admin/admin_salon_ids claim'lerini
// JWT'nin app_metadata'sına enjekte ediyor. Bu claim'ler auth.users tablosunun
// kendisinde DEĞİL, sadece üretilen access token'ın içinde yaşıyor — bu yüzden
// supabase.auth.getUser() ile okunamaz, access_token'ı elle decode etmemiz gerekiyor.
export type AppMetadataClaims = {
  is_platform_admin?: boolean;
  admin_salon_ids?: string[];
};

export function decodeAccessTokenClaims(accessToken: string): {
  app_metadata?: AppMetadataClaims;
} {
  const payload = accessToken.split(".")[1];
  const json = Buffer.from(payload, "base64url").toString("utf-8");
  return JSON.parse(json);
}
