import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  // Meta/AI testleri sahte sunucu ister: playwright.meta.config.ts
  testIgnore: ["meta/**"],
  // Testler aynı test salonunun (test1) verisini paylaşıyor — paralel
  // koşunca birbirinin müşterisini/çalışanını görüp bozuluyor.
  workers: 1,
  // Dev sunucusu her sayfayı ilk açılışta derliyor; varsayılan 5 sn yetmiyor.
  timeout: 120_000,
  expect: { timeout: 30_000 },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
  },
  use: {
    baseURL: "http://localhost:3000",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
