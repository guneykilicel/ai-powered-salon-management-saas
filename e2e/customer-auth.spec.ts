import { test, expect } from "@playwright/test";

test("müşteri kayıt olup çıkış yapıp tekrar giriş yapabiliyor", async ({ page }) => {
  const email = `e2e-customer-${Date.now()}@kuaforapp.example`;
  const password = "E2eCustomer!2026";

  await page.goto("http://test1.localhost:3000/kayit");
  await page.getByLabel("E-posta").fill(email);
  await page.getByLabel("Şifre").fill(password);
  await page.getByRole("button", { name: "Hesap oluştur" }).click();

  await expect(page).toHaveURL(/\/hesabim$/);
  await expect(page.getByText(email)).toBeVisible();

  await page.getByRole("button", { name: "Çıkış yap" }).click();
  await expect(page).toHaveURL("http://test1.localhost:3000/");

  await page.goto("http://test1.localhost:3000/giris");
  await page.getByLabel("E-posta").fill(email);
  await page.getByLabel("Şifre").fill(password);
  await page.getByRole("button", { name: "Giriş yap" }).click();

  await expect(page).toHaveURL(/\/hesabim$/);
  await expect(page.getByText(email)).toBeVisible();
});

test("test1'deki oturum test2'ye taşınmıyor", async ({ page }) => {
  const email = `e2e-isolation-${Date.now()}@kuaforapp.example`;
  const password = "E2eIsolation!2026";

  await page.goto("http://test1.localhost:3000/kayit");
  await page.getByLabel("E-posta").fill(email);
  await page.getByLabel("Şifre").fill(password);
  await page.getByRole("button", { name: "Hesap oluştur" }).click();
  await expect(page).toHaveURL(/\/hesabim$/);

  await page.goto("http://test2.localhost:3000/hesabim");
  await expect(page).toHaveURL(/\/giris$/);
});
