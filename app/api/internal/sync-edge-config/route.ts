import { NextResponse } from "next/server";
import { syncTenantDomainsToEdgeConfig } from "@/lib/tenant/edge-config-sync";

// Supabase Database Webhook (salon_domains insert/update/delete) bu route'u
// çağırır — Postgres'teki güncel domain haritasını Vercel Edge Config'e yazar.
// x-sync-secret header'ı EDGE_CONFIG_SYNC_SECRET ile eşleşmezse istek reddedilir.
async function handleSync(request: Request) {
  const secret = request.headers.get("x-sync-secret");
  if (!secret || secret !== process.env.EDGE_CONFIG_SYNC_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const result = await syncTenantDomainsToEdgeConfig();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  return handleSync(request);
}

export async function GET(request: Request) {
  return handleSync(request);
}
