import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ALL_TOOLS, ANTHROPIC_TOOLS, executeTool } from "./index";
import type { ToolContext } from "./types";

const CTX: ToolContext = {
  salonId: "s1",
  salonName: "Test Salon",
  timezone: "Europe/Istanbul",
  adAccountId: "act_111111",
  pageId: "222222",
  igAccountId: null,
  currency: "TRY",
  dailyBudgetCap: 300,
  targetLat: null,
  targetLng: null,
  targetRadiusKm: 5,
  whatsappNumber: null,
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  process.env.META_SYSTEM_USER_TOKEN = "t";
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const calledUrls = () => fetchMock.mock.calls.map((c) => String(c[0]));

describe("araç tanımları", () => {
  it("hiçbir araç hesap numarası parametresi almaz", () => {
    for (const t of ANTHROPIC_TOOLS) {
      const props = Object.keys((t.input_schema as { properties?: object }).properties ?? {});
      expect(props.some((p) => /account|act_/i.test(p)), t.name).toBe(false);
    }
  });

  it("isimler benzersiz ve Anthropic tanımı şemadan üretiliyor", () => {
    expect(new Set(ALL_TOOLS.map((t) => t.name)).size).toBe(ALL_TOOLS.length);
    const insights = ANTHROPIC_TOOLS.find((t) => t.name === "get_insights")!;
    expect(insights.input_schema.type).toBe("object");
    expect(insights).not.toHaveProperty("input_schema.$schema");
    expect(insights.eager_input_streaming).toBe(true);
  });
});

describe("executeTool", () => {
  it("bilinmeyen araç ve geçersiz girdi Meta'ya gitmeden hata döner", async () => {
    expect(await executeTool("drop_tables", {}, CTX)).toMatchObject({ kind: "result", isError: true });
    const bad = await executeTool("get_insights", { level: "galaxy" }, CTX);
    expect(bad).toMatchObject({ kind: "result", isError: true });
    expect((bad as { content: string }).content).toContain("INVALID_JSON");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("hesap düzeyindeki sorgular yalnız bağlamdaki hesaba gider", async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ data: [] }));
    await executeTool("list_campaigns", { status: "ACTIVE" }, CTX);
    await executeTool("get_insights", { level: "account", date_preset: "last_7d" }, CTX);
    for (const url of calledUrls()) expect(url).toContain("/act_111111/");
  });

  it("başka hesaba ait kampanya ID'si reddedilir (hesap kilidi)", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ id: "999", account_id: "555555" }));
    const out = await executeTool("list_adsets", { campaign_id: "999999" }, CTX);
    expect(out).toEqual({ kind: "result", content: "Bu ID salonun reklam hesabına ait değil.", isError: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("kendi hesabının kampanyası kabul edilir ve kampanyaya göre filtrelenir", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ id: "999999", account_id: "111111" }))
      .mockResolvedValueOnce(jsonResponse({ data: [{ id: "1", name: "Set", effective_status: "ACTIVE", campaign_id: "999999", daily_budget: "25000" }] }));
    const out = await executeTool("list_adsets", { campaign_id: "999999" }, CTX);
    expect(out.kind).toBe("result");
    expect(JSON.parse((out as { content: string }).content)[0]).toMatchObject({ daily_budget_try: 250 });
    expect(decodeURIComponent(calledUrls()[1])).toContain('"field":"campaign.id"');
  });

  it("Meta hatası modele sade mesajla döner, istisna fırlatmaz", async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ error: { message: "limit", code: 17 } }, 400));
    const out = await executeTool("get_account_overview", {}, CTX);
    expect(out).toMatchObject({ kind: "result", isError: true });
    expect((out as { content: string }).content).toContain("istek sınırında");
  });
});
