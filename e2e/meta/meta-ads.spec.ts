import fs from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import { PLATFORM_ADMIN_EMAIL, SALON_ADMIN_EMAIL, platformAdminPassword, salonAdminPassword } from "../credentials";

// Sahte Meta + Claude ile uçtan uca: bağlama rehberi → admin onayı → panelde
// hesap → AI sohbet → onay kartı → Reddet / Onayla (Meta'ya giden yazma isteği
// sahte sunucuda doğrulanır). Bkz. playwright.meta.config.ts.
const PANEL = "http://test-salon-1.localhost:3300";
const ADMIN = "http://localhost:3300";
const MOCK = "http://localhost:3401";
const SALON_ID = "0ce174a9-8632-4692-96d5-8d44dfc02697";

const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .map((l) => l.match(/^([A-Z_]+)=(.*)$/))
    .filter((m): m is RegExpMatchArray => m !== null)
    .map((m) => [m[1], m[2].trim().replace(/^["']|["']$/g, "")]),
);

// Test salonunun Meta bağlantısını ve AI kayıtlarını siler (service-role REST)
async function cleanup() {
  const headers = { apikey: env.SUPABASE_SECRET_KEY, Authorization: `Bearer ${env.SUPABASE_SECRET_KEY}` };
  for (const table of ["salon_meta_accounts", "ai_conversations", "ai_pending_actions"]) {
    await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${table}?salon_id=eq.${SALON_ID}`, { method: "DELETE", headers });
  }
  await fetch(`${MOCK}/__reset`);
}

async function login(page: Page, base: string, email: string, password: string, path: string) {
  await page.goto(`${base}${path}`);
  await page.getByLabel("E-posta").fill(email);
  await page.getByLabel("Şifre").fill(password);
  await page.getByRole("button", { name: "Giriş yap" }).click();
}

async function ask(page: Page, text: string) {
  await page.getByLabel("Mesajınız").fill(text);
  await page.getByRole("button", { name: "Gönder" }).click();
  await expect(page.getByText("Onayınız gerekiyor").last()).toBeVisible();
}

test.beforeAll(cleanup);
test.afterAll(cleanup);

test("Meta bağlama, AI önerisi ve onay/ret akışı", async ({ browser }) => {
  const panel = await (await browser.newContext()).newPage();
  await login(panel, PANEL, SALON_ADMIN_EMAIL, salonAdminPassword(), "/panel/giris");
  await expect(panel).toHaveURL(/\/panel$/);

  // 1) Bağlama rehberi
  await panel.goto(`${PANEL}/panel/reklam`);
  await panel.getByRole("link", { name: "Hesabımı bağla" }).click();
  await expect(panel.getByText("9990001")).toBeVisible();
  await panel.locator('input[name="ad_account_id"]').fill("123456789");
  await panel.locator('input[name="page_id"]').fill("5550002");
  await panel.getByRole("button", { name: "Kontrol et" }).click();
  await expect(panel.getByText("Reklam hesabınız henüz bizimle paylaşılmamış")).toBeVisible();
  await expect(panel).toHaveURL(/\/panel\/reklam\/baglan$/);
  await panel.locator('input[name="ad_account_id"]').fill("act_5550001");
  await panel.locator('input[name="page_id"]').fill("5550002");
  await panel.getByRole("button", { name: "Kontrol et" }).click();
  await expect(panel.getByText("Onay bekleniyor")).toBeVisible();

  // 2) Platform admin onayı
  const admin = await (await browser.newContext()).newPage();
  await login(admin, ADMIN, PLATFORM_ADMIN_EMAIL, platformAdminPassword(), "/admin/giris");
  await expect(admin).toHaveURL(/\/admin$/);
  await admin.goto(`${ADMIN}/admin/salons/${SALON_ID}`);
  await admin.getByRole("button", { name: "Bağlantıyı onayla" }).click();
  await expect(admin.getByText("Bağlı", { exact: true })).toBeVisible();

  // 3) Panelde bağlı hesap ve asistan
  await panel.reload();
  await expect(panel.getByText("E2E Reklam Hesabı")).toBeVisible();
  await expect(panel.getByText("E2E Salon Sayfası")).toBeVisible();

  // 4) AI önerisi → Reddet: Meta'ya yazma gitmez
  await ask(panel, "Reklam setinin bütçesini düşür");
  await expect(panel.getByText("Bütçe düşürmeyi onayınıza sundum.")).toBeVisible();
  await expect(panel.getByText('"E2E Reklam Seti" reklam seti günlük bütçesi 200 TL → 100 TL olacak.')).toBeVisible();
  await panel.getByRole("button", { name: "Reddet" }).click();
  await expect(panel.getByText(/Salon sahibi reddetti, uygulanmadı/)).toBeVisible();
  expect(await (await fetch(`${MOCK}/__calls`)).json()).toEqual([]);

  // 5) Yeni öneri → Onayla: Meta'ya tek bir bütçe isteği gider
  await ask(panel, "Tamam, şimdi düşür");
  await panel.getByRole("button", { name: "Onayla" }).click();
  await expect(panel.getByText(/Salon sahibi onayladı ve uygulandı/)).toBeVisible();
  const calls = (await (await fetch(`${MOCK}/__calls`)).json()) as { path: string; body: Record<string, string> }[];
  expect(calls).toEqual([{ path: "55500011", body: { daily_budget: "10000" } }]);

  // 6) Admin ana sayfası salon bazlı AI kullanımını gösteriyor
  await admin.goto(`${ADMIN}/admin`);
  await expect(admin.getByText(/AI kullanımı \(bu ay\)/)).toBeVisible();
  // Kullanım tablosunda test salonu (AI sahte sunucudan token sayısı aldı)
  await expect(admin.locator("section").filter({ hasText: "AI kullanımı" }).getByRole("cell", { name: "Test Salon Bir" })).toBeVisible();
});
