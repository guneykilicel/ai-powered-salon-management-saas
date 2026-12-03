import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { decodeAccessTokenClaims } from "@/lib/supabase/jwt";

// Panel görsel yüklemeleri artık tarayıcıdan doğrudan Vercel Blob'a gidiyor
// (Server Action'ın ~1MB body limitini ve Vercel Functions'ın platform
// seviyesindeki request body sınırını hiç görmeden) — bu route sadece kısa
// ömürlü, yetkilendirilmiş bir client token üretiyor.
export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const supabase = await createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) throw new Error("not_authenticated");

        // pathname sözleşmesi: "salons/{salonId}/...". Sadece o salonun
        // admini (veya platform admini) o salon için görsel yükleyebilir.
        const salonId = pathname.split("/")[1];
        const claims = decodeAccessTokenClaims(session.access_token);
        const isPlatformAdmin = claims.app_metadata?.is_platform_admin === true;
        const isSalonAdmin = claims.app_metadata?.admin_salon_ids?.includes(salonId) ?? false;

        if (!isPlatformAdmin && !isSalonAdmin) {
          throw new Error("not_authorized");
        }

        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"],
          addRandomSuffix: true,
        };
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "upload_failed" },
      { status: 400 },
    );
  }
}
