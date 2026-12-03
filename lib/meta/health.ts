import type { VerifyResult } from "./accounts";

type Status = "pending" | "connected" | "lost";

// Günlük sağlık kontrolünde bir bağlantının yeni durumu. Yalnız Meta "erişim
// yok" dediğinde düşürülür; token/limit/ağ hataları salonun sorunu değildir,
// durum değişmez (token sorunu cron yanıtında ayrıca raporlanır).
export function nextMetaStatus(current: Status, result: VerifyResult): Status {
  if (current === "pending") return "pending";
  if (result.ok) return "connected";
  if (result.reason === "no_ad_account_access" || result.reason === "no_page_access") return "lost";
  return current;
}
