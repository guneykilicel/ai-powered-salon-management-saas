import { describe, expect, it, vi } from "vitest";
import { classifyMetaError, GRAPH_API_VERSION, MetaApiError, metaGet, metaPost, parseUsageHeaders } from "./client";

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
}

describe("classifyMetaError", () => {
  it.each([
    [400, { code: 17 }, "rate_limit"],
    [400, { code: 80004 }, "rate_limit"],
    [429, {}, "rate_limit"],
    [400, { code: 190, error_subcode: 463 }, "auth"],
    [400, { code: 100, error_subcode: 33 }, "not_found"],
    [403, { code: 200 }, "permission"],
    [400, { code: 10 }, "permission"],
    [500, { code: 1 }, "other"],
  ] as const)("HTTP %s %j → %s", (status, err, kind) => {
    expect(classifyMetaError(status, err)).toBe(kind);
  });
});

describe("parseUsageHeaders", () => {
  it("hesap başına kullanımın en yüksek yüzdesini ve bekleme süresini alır", () => {
    const headers = new Headers({
      "x-business-use-case-usage": JSON.stringify({
        "100000000000001": [
          { type: "ads_management", call_count: 12, total_cputime: 40, total_time: 8, estimated_time_to_regain_access: 0 },
          { type: "ads_insights", call_count: 3, total_cputime: 5, total_time: 2, estimated_time_to_regain_access: 7 },
        ],
      }),
      "x-app-usage": JSON.stringify({ call_count: 55, total_cputime: 1, total_time: 1 }),
    });
    expect(parseUsageHeaders(headers)).toEqual({ maxPercent: 55, regainAccessMinutes: 7 });
  });

  it("başlık yoksa ya da bozuksa null döner", () => {
    expect(parseUsageHeaders(new Headers())).toBeNull();
    expect(parseUsageHeaders(new Headers({ "x-app-usage": "{bozuk" }))).toBeNull();
  });
});

describe("metaGet / metaPost", () => {
  it("token'ı URL'ye değil Authorization başlığına koyar, sürümü sabitler", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: "act_1", name: "Test" }));
    const { data } = await metaGet("act_1", { fields: "name" }, { token: "GIZLI", fetch: fetchMock });

    expect(data).toEqual({ id: "act_1", name: "Test" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`https://graph.facebook.com/${GRAPH_API_VERSION}/act_1?fields=name`);
    expect(url).not.toContain("GIZLI");
    expect(init.headers.Authorization).toBe("Bearer GIZLI");
  });

  it("POST parametrelerini gövdede gönderir, undefined olanları atlar", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ success: true }));
    await metaPost("123", { status: "PAUSED", daily_budget: undefined }, { token: "t", fetch: fetchMock });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`https://graph.facebook.com/${GRAPH_API_VERSION}/123`);
    expect(init.method).toBe("POST");
    expect(String(init.body)).toBe("status=PAUSED");
  });

  it("Graph hatasını sınıflandırılmış MetaApiError olarak fırlatır", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ error: { message: "User request limit reached", code: 17, fbtrace_id: "abc" } }, 400),
    );
    const err = await metaGet("act_1", {}, { token: "t", fetch: fetchMock }).catch((e) => e);

    expect(err).toBeInstanceOf(MetaApiError);
    expect(err).toMatchObject({ kind: "rate_limit", code: 17, status: 400, fbtraceId: "abc" });
  });

  it("token yoksa istek atmadan auth hatası verir", async () => {
    const fetchMock = vi.fn();
    const prev = process.env.META_SYSTEM_USER_TOKEN;
    delete process.env.META_SYSTEM_USER_TOKEN;
    try {
      await expect(metaGet("act_1", {}, { fetch: fetchMock })).rejects.toMatchObject({ kind: "auth" });
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      if (prev !== undefined) process.env.META_SYSTEM_USER_TOKEN = prev;
    }
  });
});
