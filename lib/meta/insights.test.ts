import { describe, expect, it, vi } from "vitest";
import { fillDays, getDailyInsights, getInsightsSummary, MESSAGING_STARTED, summarizeInsights } from "./insights";

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
}

describe("summarizeInsights", () => {
  it("gerçek Meta satırından harcama, mesaj ve mesaj başı maliyeti çıkarır", () => {
    expect(
      summarizeInsights({
        spend: "28936.31",
        impressions: "170847",
        reach: "39920",
        clicks: "3923",
        actions: [
          { action_type: "link_click", value: "1041" },
          { action_type: "onsite_conversion.messaging_conversation_replied_7d", value: "384" },
          { action_type: MESSAGING_STARTED, value: "365" },
        ],
      }),
    ).toEqual({ spend: 28936.31, impressions: 170847, reach: 39920, clicks: 3923, messages: 365, costPerMessage: 79.28 });
  });

  it("satır yoksa (harcama yok) sıfırlar, maliyet hesaplanmaz", () => {
    expect(summarizeInsights(undefined)).toEqual({
      spend: 0,
      impressions: 0,
      reach: 0,
      clicks: 0,
      messages: 0,
      costPerMessage: null,
    });
  });
});

describe("getInsightsSummary / getDailyInsights", () => {
  it("dönem ve alanları Meta'ya doğru gönderir", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ data: [] }));
    await getInsightsSummary("act_1", "last_7d", { token: "t", fetch: fetchMock });
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain("/act_1/insights?");
    expect(url).toContain("date_preset=last_7d");
  });

  it("günlük satırları gün/harcama/mesaj olarak döner", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        data: [
          { date_start: "2026-12-01", spend: "100.5", actions: [{ action_type: MESSAGING_STARTED, value: "2" }] },
          { date_start: "2026-12-02", spend: "50" },
        ],
      }),
    );
    expect(await getDailyInsights("act_1", "last_7d", { token: "t", fetch: fetchMock })).toEqual([
      { day: "2026-12-01", spend: 100.5, messages: 2 },
      { day: "2026-12-02", spend: 50, messages: 0 },
    ]);
    expect(String(fetchMock.mock.calls[0][0])).toContain("time_increment=1");
  });
});

describe("fillDays", () => {
  it("eksik günleri sıfırla doldurur", () => {
    expect(fillDays([{ day: "2026-12-02", spend: 5, messages: 1 }], "2026-12-01", "2026-12-03")).toEqual([
      { day: "2026-12-01", spend: 0, messages: 0 },
      { day: "2026-12-02", spend: 5, messages: 1 },
      { day: "2026-12-03", spend: 0, messages: 0 },
    ]);
  });
});
