import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Vercel Cron bu route'u düzenli çağırır — Supabase Free plan ~1 hafta
// hareketsizlikte projeyi otomatik duraklattığı için gerçek bir sorgu atıp
// projeyi aktif tutuyor. Vercel, CRON_SECRET ayarlıysa cron isteklerine
// otomatik `Authorization: Bearer <CRON_SECRET>` ekler; bu route'u doğrudan
// dışarıdan çağırmaya çalışan istekler bu kontrolden geçemez.
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const { error } = await supabase.from("salons").select("id").limit(1);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, pinged_at: new Date().toISOString() });
}
