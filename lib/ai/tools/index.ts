import type Anthropic from "@anthropic-ai/sdk";
import { MetaApiError } from "@/lib/meta/client";
import { ToolError } from "./meta-guard";
import { READ_TOOLS } from "./read";
import { WRITE_TOOLS } from "./write";
import { toAnthropicTool, type AiTool, type ToolContext } from "./types";

// Sıra sabit: araç listesi prompt önbelleğinin parçası, değişirse önbellek bozulur.
export const ALL_TOOLS: AiTool[] = [...READ_TOOLS, ...WRITE_TOOLS];

export const BY_NAME = new Map(ALL_TOOLS.map((t) => [t.name, t]));

export const ANTHROPIC_TOOLS: Anthropic.Tool[] = ALL_TOOLS.map(toAnthropicTool);

export type ToolOutcome =
  | { kind: "result"; content: string; isError: boolean }
  // Yazma aracı: çalıştırılmadı, kuaför onayına düştü (Faz 4)
  | { kind: "proposal"; tool: AiTool; input: unknown; summary: string; amountTry: number | null };

function metaErrorMessage(e: MetaApiError): string {
  switch (e.kind) {
    case "rate_limit":
      return "Meta şu an istek sınırında, biraz sonra tekrar denenmeli.";
    case "auth":
      return "Platformun Meta bağlantısında sorun var (token).";
    case "permission":
      return e.userMessage ? `Meta izin vermedi: ${e.userMessage}` : "Bu işlem için Meta'da yetki yok.";
    case "not_found":
      return "Bu nesneye erişim yok ya da nesne bulunamadı.";
    default:
      return `Meta hatası: ${e.userMessage ?? e.message}`;
  }
}

// Modelin istediği aracı doğrular ve çalıştırır. Girdi eager streaming ile
// sunucuda doğrulanmadan geldiği için önce Zod şemasıyla kontrol edilir;
// başarısızsa INVALID_JSON hatası döner (model düzeltip tekrar dener).
export async function executeTool(name: string, rawInput: unknown, ctx: ToolContext): Promise<ToolOutcome> {
  const tool = BY_NAME.get(name);
  if (!tool) return { kind: "result", content: `Bilinmeyen araç: ${name}`, isError: true };

  const parsed = tool.schema.safeParse(rawInput ?? {});
  if (!parsed.success) {
    return {
      kind: "result",
      content: JSON.stringify({ INVALID_JSON: JSON.stringify(rawInput), issues: parsed.error.issues.map((i) => i.message) }),
      isError: true,
    };
  }

  try {
    if (tool.kind === "write") {
      const proposal = await tool.propose!(parsed.data, ctx);
      return { kind: "proposal", tool, input: parsed.data, ...proposal };
    }
    const result = await tool.run(parsed.data, ctx);
    return { kind: "result", content: JSON.stringify(result), isError: false };
  } catch (e) {
    if (e instanceof ToolError) return { kind: "result", content: e.message, isError: true };
    if (e instanceof MetaApiError) return { kind: "result", content: metaErrorMessage(e), isError: true };
    throw e;
  }
}
