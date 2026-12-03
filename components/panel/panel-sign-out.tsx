"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function PanelSignOut({ className }: { className?: string }) {
  const router = useRouter();

  async function handleSignOut() {
    await createClient().auth.signOut();
    router.push("/panel/giris");
    router.refresh();
  }

  return (
    <button type="button" onClick={handleSignOut} className={className} title="Çıkış yap">
      <LogOut className="size-4" />
      <span className="hidden sm:inline">Çıkış</span>
    </button>
  );
}
