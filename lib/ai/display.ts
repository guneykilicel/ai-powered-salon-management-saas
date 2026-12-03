// Saklanan Messages API bloklarını (ai_messages.content) sohbet ekranındaki
// balonlara çevirir: kuaförün yazdıkları ve asistanın metinleri görünür;
// araç sonuçları, sistem (bağlam) mesajları ve düşünme blokları gizlenir.
// Bir kullanıcı sorusuna verilen cevap birden çok model turuna (araç
// döngüsü) yayıldığı için aradaki asistan metinleri tek balonda birleşir.

import { ACTION_NOTE_PREFIX, REPORT_REQUEST_PREFIX } from "./pending";

// event: onay/ret sonrası konuşmaya eklenen işlem notu (küçük durum satırı)
export type DisplayMessage = { role: "user" | "assistant" | "event"; text: string };

type StoredBlock = { type?: string; text?: string };
type StoredRow = { role: string; content: unknown };

function texts(content: unknown): string[] {
  if (typeof content === "string") return [content];
  if (!Array.isArray(content)) return [];
  return (content as StoredBlock[]).filter((b) => b?.type === "text" && typeof b.text === "string").map((b) => b.text!);
}

export function toDisplayMessages(rows: StoredRow[]): DisplayMessage[] {
  const out: DisplayMessage[] = [];
  for (const row of rows) {
    if (row.role === "system") continue;
    const parts = texts(row.content).map((t) => t.trim()).filter(Boolean);
    if (parts.length === 0) continue; // ör. yalnız tool_result taşıyan kullanıcı turu
    const text = parts.join("\n\n");
    if (row.role === "user" && text.startsWith(ACTION_NOTE_PREFIX)) {
      out.push({ role: "event", text: text.slice(ACTION_NOTE_PREFIX.length).trim() });
      continue;
    }
    if (row.role === "user" && text.startsWith(REPORT_REQUEST_PREFIX)) {
      out.push({ role: "event", text: "Haftalık rapor otomatik hazırlandı" });
      continue;
    }
    const last = out[out.length - 1];
    if (row.role === "assistant" && last?.role === "assistant") {
      last.text = `${last.text}\n\n${text}`;
    } else {
      out.push({ role: row.role === "assistant" ? "assistant" : "user", text });
    }
  }
  return out;
}
