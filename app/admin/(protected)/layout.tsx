import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { decodeAccessTokenClaims } from "@/lib/supabase/jwt";
import { WheelMark } from "@/components/ui/wheel-mark";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect("/admin/giris");
  }

  const claims = decodeAccessTokenClaims(session.access_token);
  if (claims.app_metadata?.is_platform_admin !== true) {
    redirect("/admin/giris");
  }

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-background/85 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center gap-2.5 px-6 py-4">
          <Link href="/admin" className="flex items-center gap-2.5">
            <WheelMark className="size-6 text-primary" />
            <span className="font-heading text-lg font-semibold tracking-tight">
              Platform Admin
            </span>
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
        {children}
      </main>
    </div>
  );
}
