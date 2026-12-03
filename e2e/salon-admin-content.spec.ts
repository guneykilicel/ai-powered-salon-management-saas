import { test, expect } from "@playwright/test";
import { SALON_ADMIN_EMAIL, salonAdminPassword } from "./credentials";

// Faz 8'de oluşturulan salon admin test hesabı.
const ADMIN_EMAIL = SALON_ADMIN_EMAIL;
const ADMIN_PASSWORD = salonAdminPassword();

test("salon admin içerik değişikliği public sayfaya yansıyor", async ({ page }) => {
  await page.goto("http://test1.localhost:3000/panel/giris");
  await page.getByLabel("E-posta").fill(ADMIN_EMAIL);
  await page.getByLabel("Şifre").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page).toHaveURL(/\/panel$/);

  await page.goto("http://test1.localhost:3000/panel/icerik");
  const uniqueHeadline = `E2E test başlığı ${Date.now()}`;
  await page.locator("#hero_headline").fill(uniqueHeadline);
  await page
    .locator("form")
    .filter({ has: page.locator("#hero_headline") })
    .getByRole("button", { name: "Kaydet" })
    .click();

  await page.goto("http://test1.localhost:3000/");
  await expect(page.getByText(uniqueHeadline)).toBeVisible();
});
