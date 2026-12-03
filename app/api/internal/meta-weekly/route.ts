import { NextResponse } from "next/server";
import { runWeeklyReports } from "@/lib/ai/weekly";

// Vercel Cron her pazartesi sabahı çağırır: bağlı salonlar için AI haftalık
// reklam raporu. CRON_SECRET kontrolü keep-alive ile aynı.
export async function GET(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const results = await runWeeklyReports();
  return NextResponse.json({ ok: results.every((r) => r.status !== "error"), results });
}
