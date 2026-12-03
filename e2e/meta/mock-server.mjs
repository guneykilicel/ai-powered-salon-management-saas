// E2E için sahte Meta Graph API + Anthropic Messages API (akışlı) sunucusu.
// Gerçek Meta'ya ve Claude'a hiç gidilmez, para harcanmaz. Yapılan yazma
// istekleri /__calls ile test tarafından okunur.
import http from "node:http";

const PORT = Number(process.env.MOCK_PORT ?? 3401);
export const IDS = { account: "5550001", page: "5550002", adset: "55500011", portfolio: "9990001" };
const calls = [];
let adsetBudget = "20000";

const json = (res, status, body) => {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};

function graph(req, res, url, body) {
  const path = url.pathname.replace(/^\/v[\d.]+\//, "");
  const fields = url.searchParams.get("fields") ?? "";
  if (req.method === "POST") {
    calls.push({ path, body: Object.fromEntries(new URLSearchParams(body)) });
    if (path === IDS.adset) adsetBudget = new URLSearchParams(body).get("daily_budget") ?? adsetBudget;
    return json(res, 200, { success: true });
  }
  if (path === `act_${IDS.account}`) {
    if (fields === "user_tasks") return json(res, 200, { id: path, user_tasks: ["ANALYZE", "ADVERTISE"] });
    return json(res, 200, {
      id: path,
      name: "E2E Reklam Hesabı",
      currency: "TRY",
      timezone_name: "Europe/Istanbul",
      account_status: 1,
      user_tasks: ["ANALYZE", "ADVERTISE"],
      amount_spent: "0",
    });
  }
  if (path.startsWith("act_")) {
    if (path.includes("/")) return json(res, 200, { data: [] }); // insights, campaigns… boş
    return json(res, 400, { error: { message: "Unsupported get request", code: 100, error_subcode: 33 } });
  }
  if (path === `${IDS.portfolio}/client_pages`) {
    return json(res, 200, { data: [{ id: IDS.page, name: "E2E Salon Sayfası", permitted_tasks: ["PROFILE_PLUS_ADVERTISE"] }] });
  }
  if (path === `${IDS.portfolio}/owned_pages`) return json(res, 200, { data: [] });
  if (path === IDS.adset) {
    if (fields === "account_id") return json(res, 200, { id: IDS.adset, account_id: IDS.account });
    return json(res, 200, { id: IDS.adset, name: "E2E Reklam Seti", daily_budget: adsetBudget });
  }
  return json(res, 400, { error: { message: `mock: bilinmeyen ${req.method} ${path}`, code: 100, error_subcode: 33 } });
}

// Claude: son kullanıcı turu araç sonucu taşıyorsa kısa metin, değilse
// update_budget aracını çağırır (bütçeyi 100 TL'ye düşürme önerisi).
function anthropic(res, body) {
  const req = JSON.parse(body);
  const lastUser = [...req.messages].reverse().find((m) => m.role === "user");
  const afterTool = Array.isArray(lastUser?.content) && lastUser.content.some((b) => b.type === "tool_result");
  const events = [];
  const send = (type, data) => events.push(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
  send("message_start", {
    message: {
      id: `msg_${Date.now()}`,
      type: "message",
      role: "assistant",
      model: req.model,
      content: [],
      stop_reason: null,
      stop_sequence: null,
      usage: { input_tokens: 10, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
    },
  });
  if (afterTool) {
    send("content_block_start", { index: 0, content_block: { type: "text", text: "" } });
    send("content_block_delta", { index: 0, delta: { type: "text_delta", text: "Bütçe düşürmeyi onayınıza sundum." } });
    send("content_block_stop", { index: 0 });
    send("message_delta", { delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 8 } });
  } else {
    send("content_block_start", { index: 0, content_block: { type: "tool_use", id: `toolu_${Date.now()}`, name: "update_budget", input: {} } });
    send("content_block_delta", {
      index: 0,
      delta: { type: "input_json_delta", partial_json: JSON.stringify({ object_type: "adset", object_id: IDS.adset, daily_budget_try: 100 }) },
    });
    send("content_block_stop", { index: 0 });
    send("message_delta", { delta: { stop_reason: "tool_use", stop_sequence: null }, usage: { output_tokens: 20 } });
  }
  send("message_stop", {});
  res.writeHead(200, { "content-type": "text/event-stream" });
  res.end(events.join(""));
}

http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const url = new URL(req.url, `http://localhost:${PORT}`);
      if (url.pathname === "/health") return json(res, 200, { ok: true });
      if (url.pathname === "/__calls") return json(res, 200, calls);
      if (url.pathname === "/__reset") {
        calls.length = 0;
        adsetBudget = "20000";
        return json(res, 200, { ok: true });
      }
      if (url.pathname.endsWith("/v1/messages")) return anthropic(res, body);
      return graph(req, res, url, body);
    });
  })
  .listen(PORT, () => console.log(`meta/anthropic mock :${PORT}`));
