import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

// Bir AI aracının çalıştığı salon bağlamı. Reklam hesabı ve sayfa burada,
// sunucuda salondan okunur; araç girdilerinde hesap numarası YOKTUR — tek
// platform token'ı tüm salonların hesaplarına eriştiği için AI'nın başka bir
// hesabı hedefleyememesi bu sözleşmeye dayanır.
export type ToolContext = {
  salonId: string;
  salonName: string;
  timezone: string;
  adAccountId: string;
  pageId: string | null;
  // Instagram DM reklamlarında reklamı yayınlayan Instagram hesabı
  igAccountId: string | null;
  currency: string;
  dailyBudgetCap: number;
  targetLat: number | null;
  targetLng: number | null;
  targetRadiusKm: number;
  whatsappNumber: string | null;
};

export type PendingProposal = {
  // Kuaföre onay kartında gösterilecek sade Türkçe açıklama
  summary: string;
  // Günlük bütçe etkisi (TL); bütçe değiştirmeyen işlemlerde null
  amountTry: number | null;
};

export type AiTool<S extends z.ZodType = z.ZodType> = {
  name: string;
  description: string;
  schema: S;
  // read: hemen çalışır. write: önce kuaför onayına düşer (Faz 4).
  kind: "read" | "write";
  run: (input: z.infer<S>, ctx: ToolContext) => Promise<unknown>;
  // Yalnız write araçları: onaydan önce girdiyi doğrular (hesap kilidi,
  // bütçe tavanı) ve onay kartı metnini üretir. Hata fırlatırsa öneri reddedilir.
  propose?: (input: z.infer<S>, ctx: ToolContext) => Promise<PendingProposal>;
};

export function defineTool<S extends z.ZodType>(tool: AiTool<S>): AiTool<S> {
  return tool;
}

// Zod şemasından Anthropic araç tanımı. eager_input_streaming açık: girdi
// sunucuda doğrulanmadan akar, bu yüzden her çağrı çalışmadan önce aynı Zod
// şemasıyla yeniden doğrulanır (lib/ai/tools/index.ts → executeTool).
export function toAnthropicTool(tool: AiTool): Anthropic.Tool {
  const schema = z.toJSONSchema(tool.schema) as Record<string, unknown>;
  delete schema.$schema;
  return {
    name: tool.name,
    description: tool.description,
    input_schema: schema as Anthropic.Tool.InputSchema,
    eager_input_streaming: true,
  };
}
