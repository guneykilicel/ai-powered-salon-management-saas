import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ToolContext } from "./types";

vi.mock("@/lib/ai/salon-images", () => ({
  getSalonImages: async () => [{ url: "https://img.example/salon.jpg", label: "Galeri 1" }],
}));

const { executeTool } = await import("./index");
const { createCampaignFromTemplate, publishCampaign, updateBudget } = await import("./write");

const CTX: ToolContext = {
  salonId: "s1",
  salonName: "Test Salon",
  timezone: "Europe/Istanbul",
  adAccountId: "act_111111",
  pageId: "222222",
  igAccountId: "333333",
  currency: "TRY",
  dailyBudgetCap: 250,
  targetLat: 40.2,
  targetLng: 29,
  targetRadiusKm: 5,
  whatsappNumber: "+905321234567",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

type Call = { url: string; method: string; body: URLSearchParams | null };
let calls: Call[];
let tasks: string[];

// Meta'yı URL'ye göre taklit eden sahte fetch
function metaFake(url: string, init?: RequestInit): Response {
  const method = init?.method ?? "GET";
  calls.push({ url, method, body: init?.body instanceof URLSearchParams ? init.body : null });
  if (url === "https://img.example/salon.jpg") return new Response(new Uint8Array([1, 2, 3]));
  const path = new URL(url).pathname.replace(/^\/v[\d.]+\//, "");
  if (method === "GET" && url.includes("fields=user_tasks")) return json({ user_tasks: tasks });
  if (method === "GET" && url.includes("fields=account_id")) return json({ account_id: "111111" });
  if (method === "GET" && path === "99999" && url.includes("daily_budget")) return json({ name: "Kampanya", daily_budget: undefined });
  if (method === "GET" && path === "99999") return json({ name: "Kampanya" });
  if (method === "GET" && path === "act_111111/adsets") return json({ data: [{ daily_budget: "20000" }, { daily_budget: "10000" }] });
  if (method === "GET" && path === "88888") return json({ name: "Set", daily_budget: "10000" });
  if (method === "POST" && path === "act_111111/adimages") return json({ images: { bytes: { hash: "HASH" } } });
  if (method === "POST" && path === "act_111111/campaigns") return json({ id: "C1" });
  if (method === "POST" && path === "act_111111/adsets") return json({ id: "S1" });
  if (method === "POST" && path === "act_111111/adcreatives") return json({ id: "CR1" });
  if (method === "POST" && path === "act_111111/ads") return json({ id: "A1" });
  if (method === "POST") return json({ success: true });
  return json({ error: { message: `beklenmeyen ${method} ${path}`, code: 1 } }, 400);
}

beforeEach(() => {
  process.env.META_SYSTEM_USER_TOKEN = "t";
  calls = [];
  tasks = ["ANALYZE", "ADVERTISE"];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => metaFake(String(url), init)));
});
afterEach(() => vi.unstubAllGlobals());

const posts = () => calls.filter((c) => c.method === "POST");

const CREATE = {
  template: "balayaj",
  destination: "instagram_direct",
  campaign_name: "Balayaj kampanyası",
  daily_budget_try: 150,
  primary_text: "Saçınızı yıpratmadan doğal balayaj geçişleri. Hemen mesaj atın!",
  headline: "Doğal balayaj",
  image_url: "https://img.example/salon.jpg",
};

describe("yazma araçları onaysız çalışmaz", () => {
  it("model çağırınca yalnız öneri döner, Meta'ya hiçbir yazma gitmez", async () => {
    const out = await executeTool("create_campaign_from_template", CREATE, CTX);
    expect(out).toMatchObject({ kind: "proposal", amountTry: 150 });
    expect(posts()).toEqual([]);
  });
});

describe("bütçe tavanı", () => {
  it("tavanı aşan yeni kampanya Meta'ya sorulmadan reddedilir", async () => {
    const out = await executeTool("create_campaign_from_template", { ...CREATE, daily_budget_try: 300 }, CTX);
    expect(out).toMatchObject({ kind: "result", isError: true });
    expect((out as { content: string }).content).toContain("250 TL");
    expect(calls).toEqual([]);
  });

  it("tavanı aşan bütçe artışı reddedilir", async () => {
    const out = await executeTool("update_budget", { object_type: "adset", object_id: "88888", daily_budget_try: 260 }, CTX);
    expect(out).toMatchObject({ kind: "result", isError: true });
  });

  it("reklam setleri toplamı tavanı aşan kampanya yayına alınamaz", async () => {
    // Setler 200 + 100 = 300 TL > 250 TL
    const out = await executeTool("publish_campaign", { campaign_id: "99999" }, CTX);
    expect(out).toMatchObject({ kind: "result", isError: true });
    expect(posts()).toEqual([]);
  });

  it("tavan altındaki bütçe değişikliği öneri metninde eski → yeni gösterir", async () => {
    const proposal = await updateBudget.propose!({ object_type: "adset", object_id: "88888", daily_budget_try: 120 }, CTX);
    expect(proposal.summary).toContain("100 TL → 120 TL");
  });
});

describe("yazma yetkisi", () => {
  it("hesapta ADVERTISE/MANAGE yoksa öneri oluşturulmaz", async () => {
    tasks = ["ANALYZE"];
    const out = await executeTool("update_budget", { object_type: "adset", object_id: "88888", daily_budget_try: 120 }, CTX);
    expect(out).toMatchObject({ kind: "result", isError: true });
    expect((out as { content: string }).content).toContain("düzenleme yetkisi");
  });
});

describe("kampanya kurulumu (onaylandıktan sonra)", () => {
  it("kampanya, reklam seti ve reklam DURAKLATILMIŞ oluşturulur; hedefleme kadın + salon çevresi", async () => {
    const result = await createCampaignFromTemplate.run(createCampaignFromTemplate.schema.parse(CREATE), CTX);
    expect(result).toEqual({ campaign_id: "C1", adset_id: "S1", ad_id: "A1", status: "PAUSED" });

    const byPath = (p: string) => posts().find((c) => c.url.endsWith(`/${p}`))!.body!;
    expect(byPath("act_111111/campaigns").get("status")).toBe("PAUSED");
    expect(byPath("act_111111/ads").get("status")).toBe("PAUSED");
    const adset = byPath("act_111111/adsets");
    expect(adset.get("status")).toBe("PAUSED");
    expect(adset.get("daily_budget")).toBe("15000");
    expect(adset.get("destination_type")).toBe("INSTAGRAM_DIRECT");
    const targeting = JSON.parse(adset.get("targeting")!);
    expect(targeting.genders).toEqual([2]);
    expect(targeting.geo_locations.custom_locations[0]).toMatchObject({ latitude: 40.2, longitude: 29, radius: 5 });
    const story = JSON.parse(byPath("act_111111/adcreatives").get("object_story_spec")!);
    expect(story).toMatchObject({ page_id: "222222", instagram_user_id: "333333", link_data: { image_hash: "HASH" } });
    // Hiçbir istekte ACTIVE yok
    expect(posts().some((c) => c.body?.get("status") === "ACTIVE")).toBe(false);
  });

  it("listede olmayan görsel kabul edilmez", async () => {
    const out = await executeTool("create_campaign_from_template", { ...CREATE, image_url: "https://evil.example/x.jpg" }, CTX);
    expect(out).toMatchObject({ kind: "result", isError: true });
  });

  it("yarıda hata olursa oluşturulan kampanya silinir", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) =>
        String(url).endsWith("/act_111111/adcreatives")
          ? json({ error: { message: "creative hatası", code: 100 } }, 400)
          : metaFake(String(url), init),
      ),
    );
    await expect(createCampaignFromTemplate.run(createCampaignFromTemplate.schema.parse(CREATE), CTX)).rejects.toThrow();
    const cleanup = posts().find((c) => c.url.endsWith("/C1"));
    expect(cleanup?.body?.get("status")).toBe("DELETED");
  });
});

it("publishCampaign önerisi tavan altındaysa toplam günlük bütçeyi gösterir", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) =>
      String(url).includes("/act_111111/adsets") ? json({ data: [{ daily_budget: "10000" }] }) : metaFake(String(url), init),
    ),
  );
  const proposal = await publishCampaign.propose!({ campaign_id: "99999" }, CTX);
  expect(proposal).toMatchObject({ amountTry: 100 });
  expect(proposal.summary).toContain("YAYINA ALINACAK");
});
