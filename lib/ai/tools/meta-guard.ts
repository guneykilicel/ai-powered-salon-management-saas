import { metaGet } from "@/lib/meta/client";
import type { ToolContext } from "./types";

// AI'nın verdiği bir kampanya/set/reklam ID'si gerçekten bu salonun reklam
// hesabına mı ait? Meta'ya nesnenin account_id'sini sorar; değilse çalışmayı
// durdurur. Tek platform token'ı tüm salonlara eriştiği için yabancı bir
// nesneye dokunmayı engelleyen kontrol budur.
export async function assertInAccount(objectId: string, ctx: ToolContext): Promise<void> {
  if (!/^[0-9]{5,25}$/.test(objectId)) throw new ToolError("Geçersiz ID.");
  const { data } = await metaGet<{ account_id?: string }>(objectId, { fields: "account_id" });
  if (!data.account_id || `act_${data.account_id}` !== ctx.adAccountId) {
    throw new ToolError("Bu ID salonun reklam hesabına ait değil.");
  }
}

// Platform token'ının bu hesapta reklam oluşturma/düzenleme yetkisi var mı?
// Partner paylaşımı okumaya yeter; yazmak için platform sahibinin kendi
// portföyünde paylaşılan hesabı kendine "Kampanyaları yönet" ile ataması gerekir
// (user_tasks'ta ADVERTISE/MANAGE). Yoksa onaylansa bile başarısız olacak
// bir kart kuaföre hiç gösterilmez.
export async function assertCanWrite(ctx: ToolContext): Promise<void> {
  const { data } = await metaGet<{ user_tasks?: string[] }>(ctx.adAccountId, { fields: "user_tasks" });
  if (!canWrite(data.user_tasks)) {
    throw new ToolError(
      "Platformun bu reklam hesabında düzenleme yetkisi henüz yok, bu yüzden değişiklik önerilemiyor. Salon sahibine platform yöneticisine haber vermesini söyle.",
    );
  }
}

export const canWrite = (tasks: string[] | undefined) => (tasks ?? []).some((t) => t === "ADVERTISE" || t === "MANAGE");

// Modele is_error ile dönen, kuaföre/modele gösterilebilir hata
export class ToolError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ToolError";
  }
}

// Meta bütçeleri para biriminin küçük biriminde (TRY → kuruş) döner.
export const fromMinor = (v: string | number | undefined | null) =>
  v === undefined || v === null || v === "" ? null : Number(v) / 100;
export const toMinor = (tl: number) => Math.round(tl * 100);
