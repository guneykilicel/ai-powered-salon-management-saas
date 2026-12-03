import { describe, expect, it } from "vitest";
import { toDisplayMessages } from "./display";

describe("toDisplayMessages", () => {
  it("araç döngüsünü tek soru-cevaba indirger, bağlam ve araç sonuçlarını gizler", () => {
    expect(
      toDisplayMessages([
        { role: "user", content: [{ type: "text", text: "Reklamlarım nasıl?" }] },
        { role: "system", content: "Bugün: 3 Aralık" },
        {
          role: "assistant",
          content: [
            { type: "thinking", thinking: "" },
            { type: "text", text: "Bakıyorum." },
            { type: "tool_use", id: "t1", name: "get_insights", input: {} },
          ],
        },
        { role: "user", content: [{ type: "tool_result", tool_use_id: "t1", content: "{}" }] },
        { role: "assistant", content: [{ type: "text", text: "Son 7 günde 42 mesaj geldi." }] },
        { role: "user", content: [{ type: "text", text: "Teşekkürler" }] },
      ]),
    ).toEqual([
      { role: "user", text: "Reklamlarım nasıl?" },
      { role: "assistant", text: "Bakıyorum.\n\nSon 7 günde 42 mesaj geldi." },
      { role: "user", text: "Teşekkürler" },
    ]);
  });

  it("işlem notunu olay satırı olarak gösterir", () => {
    expect(
      toDisplayMessages([
        { role: "assistant", content: [{ type: "text", text: "Onayınıza sundum." }] },
        { role: "user", content: [{ type: "text", text: "[İşlem notu] Salon sahibi onayladı ve uygulandı: X" }] },
      ]),
    ).toEqual([
      { role: "assistant", text: "Onayınıza sundum." },
      { role: "event", text: "Salon sahibi onayladı ve uygulandı: X" },
    ]);
  });

  it("metinsiz asistan turlarını (yalnız araç çağrısı) atlar", () => {
    expect(
      toDisplayMessages([
        { role: "user", content: [{ type: "text", text: "Soru" }] },
        { role: "assistant", content: [{ type: "tool_use", id: "t", name: "x", input: {} }] },
      ]),
    ).toEqual([{ role: "user", text: "Soru" }]);
  });
});
