import { defineConfig } from "@playwright/test";

// Meta reklam + AI asistanı e2e testleri: Meta Graph API ve Claude, sahte
// sunucuya (e2e/meta/mock-server.mjs) yönlendirilir — gerçek reklam hesabına
// dokunulmaz, token harcanmaz. Uygulama ayrı portta (3300) ve ayrı derleme
// klasöründe (.next-e2e) production derlemesiyle açılır — açık bir dev
// sunucusuyla çakışmaz. NEXT_PUBLIC_* değerleri derlemeye gömüldüğü için
// derleme de bu ortamla yapılır.
// Çalıştırma: npm run test:e2e:meta
const PORT = 3300;
const MOCK = "http://localhost:3401";

export default defineConfig({
  testDir: "./e2e/meta",
  workers: 1,
  timeout: 180_000,
  expect: { timeout: 30_000 },
  webServer: [
    {
      command: "node e2e/meta/mock-server.mjs",
      url: `${MOCK}/health`,
      reuseExistingServer: false,
    },
    {
      command: `npx next build && npx next start -p ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: false,
      timeout: 400_000,
      env: {
        NEXT_DIST_DIR: ".next-e2e",
        NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN: `localhost:${PORT}`,
        META_GRAPH_BASE_URL: MOCK,
        ANTHROPIC_BASE_URL: MOCK,
        ANTHROPIC_API_KEY: "mock",
        META_SYSTEM_USER_TOKEN: "mock",
        NEXT_PUBLIC_META_PARTNER_BM_ID: "9990001",
      },
    },
  ],
  use: {
    baseURL: `http://localhost:${PORT}`,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
