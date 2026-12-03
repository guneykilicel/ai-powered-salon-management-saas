import { beforeEach, describe, expect, it, vi } from "vitest";
import { normalizeAdAccountId, verifyAccess } from "./accounts";

beforeEach(() => {
  process.env.NEXT_PUBLIC_META_PARTNER_BM_ID = "100000000000009";
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

const ACCOUNT = {
  id: "act_100000000000001",
  name: "Örnek Salon Reklam Hesabı",
  currency: "TRY",
  timezone_name: "Europe/Istanbul",
  account_status: 1,
  user_tasks: ["DRAFT", "ANALYZE", "ADVERTISE"],
};

describe("normalizeAdAccountId", () => {
  it.each([
    ["100000000000001", "act_100000000000001"],
    ["act_100000000000001", "act_100000000000001"],
    [" ACT_100000000000001 ", "act_100000000000001"],
    ["act=100000000000001", "act_100000000000001"],
  ])("%s → %s", (input, expected) => {
    expect(normalizeAdAccountId(input)).toBe(expected);
  });

  it.each(["", "abc", "act_", "123", "act_12a45"])("%s → null", (input) => {
    expect(normalizeAdAccountId(input)).toBeNull();
  });
});

describe("verifyAccess", () => {
  it("hesap erişimi varsa ve sayfa portföye reklam yetkisiyle paylaşılmışsa bilgileri döner", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(ACCOUNT))
      .mockResolvedValueOnce(
        jsonResponse({
          data: [
            { id: "444", name: "Başka Salon", permitted_tasks: ["PROFILE_PLUS_ADVERTISE"] },
            { id: "555", name: "Örnek Salon", permitted_tasks: ["PROFILE_PLUS_ANALYZE", "PROFILE_PLUS_ADVERTISE"] },
          ],
        }),
      );

    const result = await verifyAccess("100000000000001", "555", { token: "t", fetch: fetchMock });

    expect(String(fetchMock.mock.calls[1][0])).toContain("/100000000000009/client_pages?");
    expect(result).toEqual({
      ok: true,
      access: {
        adAccount: { id: ACCOUNT.id, name: ACCOUNT.name, currency: "TRY", timezone: "Europe/Istanbul", status: 1, canWrite: true },
        page: { id: "555", name: "Örnek Salon" },
      },
    });
  });

  it("geçersiz numarada Meta'ya hiç gitmez", async () => {
    const fetchMock = vi.fn();
    expect(await verifyAccess("abc", null, { token: "t", fetch: fetchMock })).toMatchObject({ ok: false, reason: "invalid_id" });
    expect(await verifyAccess("100000000000001", "x1", { token: "t", fetch: fetchMock })).toMatchObject({ ok: false, reason: "invalid_id" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("paylaşılmamış hesap → no_ad_account_access", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ error: { message: "Unsupported get request", code: 100, error_subcode: 33 } }, 400),
    );
    expect(await verifyAccess("111111111", null, { token: "t", fetch: fetchMock })).toMatchObject({
      ok: false,
      reason: "no_ad_account_access",
    });
  });

  it("hesap paylaşılmış ama sayfa portföyde yok → no_page_access", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(ACCOUNT))
      .mockResolvedValueOnce(jsonResponse({ data: [{ id: "444", name: "Başka", permitted_tasks: ["PROFILE_PLUS_ADVERTISE"] }] }))
      .mockResolvedValueOnce(jsonResponse({ data: [] }));
    expect(await verifyAccess("100000000000001", "555", { token: "t", fetch: fetchMock })).toMatchObject({
      ok: false,
      reason: "no_page_access",
    });
  });

  it("sayfa yalnız analiz yetkisiyle paylaşılmışsa → no_page_access (reklam verilemez)", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(ACCOUNT))
      .mockResolvedValueOnce(jsonResponse({ data: [{ id: "555", name: "Örnek Salon", permitted_tasks: ["PROFILE_PLUS_ANALYZE"] }] }));
    expect(await verifyAccess("100000000000001", "555", { token: "t", fetch: fetchMock })).toMatchObject({
      ok: false,
      reason: "no_page_access",
    });
  });

  it("sayfa listesi sayfalıysa sonraki sayfaya da bakar", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(ACCOUNT))
      .mockResolvedValueOnce(jsonResponse({ data: [{ id: "1", name: "a" }], paging: { cursors: { after: "CUR" }, next: "https://x" } }))
      .mockResolvedValueOnce(jsonResponse({ data: [{ id: "555", name: "Örnek Salon", permitted_tasks: ["ADVERTISE"] }] }));
    const result = await verifyAccess("100000000000001", "555", { token: "t", fetch: fetchMock });
    expect(result).toMatchObject({ ok: true, access: { page: { id: "555", name: "Örnek Salon" } } });
    expect(String(fetchMock.mock.calls[2][0])).toContain("after=CUR");
  });

  it("süresi dolmuş token → token (kuaföre teknik detay gösterilmez)", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ error: { message: "Error validating access token: Session has expired", code: 190, error_subcode: 463 } }, 400),
    );
    const result = await verifyAccess("100000000000001", null, { token: "t", fetch: fetchMock });
    expect(result).toMatchObject({ ok: false, reason: "token" });
    expect(result.ok === false && result.message).not.toContain("access token");
  });
});
