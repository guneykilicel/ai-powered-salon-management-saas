import { describe, expect, it } from "vitest";
import type { VerifyResult } from "./accounts";
import { nextMetaStatus } from "./health";

const ok: VerifyResult = {
  ok: true,
  access: { adAccount: { id: "act_1", name: "x", currency: "TRY", timezone: "Europe/Istanbul", status: 1, canWrite: true }, page: null },
};
const fail = (reason: Extract<VerifyResult, { ok: false }>["reason"]): VerifyResult => ({ ok: false, reason, message: "" });

describe("nextMetaStatus", () => {
  it.each([
    ["connected", ok, "connected"],
    ["lost", ok, "connected"],
    ["connected", fail("no_ad_account_access"), "lost"],
    ["connected", fail("no_page_access"), "lost"],
    ["connected", fail("token"), "connected"],
    ["connected", fail("rate_limit"), "connected"],
    ["lost", fail("error"), "lost"],
    ["pending", ok, "pending"],
    ["pending", fail("no_ad_account_access"), "pending"],
  ] as const)("%s + %j → %s", (current, result, expected) => {
    expect(nextMetaStatus(current, result)).toBe(expected);
  });
});
