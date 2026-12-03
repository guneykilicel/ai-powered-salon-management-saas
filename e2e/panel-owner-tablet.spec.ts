import { test, expect as baseExpect } from "@playwright/test";
import { SALON_ADMIN_EMAIL, salonAdminPassword, ownerPin } from "./credentials";

// Dev sunucusu her sayfayı ilk açılışta derliyor — varsayılan 5 sn yetmiyor.
const expect = baseExpect.configure({ timeout: 60_000 });
test.setTimeout(300_000);

// Faz 8'de oluşturulan salon admin test hesabı.
const ADMIN_EMAIL = SALON_ADMIN_EMAIL;
const ADMIN_PASSWORD = salonAdminPassword();
const BASE = "http://test1.localhost:3000";
const PIN = ownerPin();

test("panel kartları, işlemler, çalışanlar ve tablet modu PIN koruması", async ({ page }) => {
  await page.goto(`${BASE}/panel/giris`);
  await page.getByLabel("E-posta").fill(ADMIN_EMAIL);
  await page.getByLabel("Şifre").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page).toHaveURL(/\/panel$/);

  // 4 kart
  for (const label of ["Panel", "Randevu", "Yönetim", "Site"]) {
    await expect(page.locator("main").getByText(label, { exact: true })).toBeVisible();
  }

  // Varsayılan işlemler geldi; Kesim'e sistem fiyatı ver
  await page.goto(`${BASE}/panel/randevu/islemler`);
  const kesim = page.locator("form").filter({ has: page.locator('input[name="name"][value="Kesim"]') });
  await expect(kesim).toHaveCount(1);
  await expect(page.locator('input[name="name"][value="Gelin Başı"]')).toBeVisible();
  await kesim.locator('input[name="default_price"]').fill("450");
  await kesim.getByRole("button", { name: "Kaydet" }).click();
  await expect(kesim.locator('input[name="default_price"]')).toHaveValue("450");

  // Çalışan ekle
  const employeeName = `E2E Çalışan ${Date.now()}`;
  await page.goto(`${BASE}/panel/yonetim/calisanlar`);
  const newForm = page.locator("form").filter({ hasText: "Yeni Çalışan" });
  await newForm.locator('input[name="full_name"]').fill(employeeName);
  await newForm.locator('input[name="monthly_salary"]').fill("25.000");
  await newForm.getByRole("button", { name: "Ekle" }).click();
  await expect(page.locator(`input[name="full_name"][value="${employeeName}"]`)).toBeVisible();

  // Sahip PIN'i + tablet modu
  await page.goto(`${BASE}/panel/yonetim/guvenlik`);
  await page.locator('input[name="pin"]').fill(PIN);
  await page.locator('input[name="pin_confirm"]').fill(PIN);
  await page.getByRole("button", { name: "Kaydet" }).click();
  await expect(page.getByText("PIN tanımlı.")).toBeVisible();

  // Üst menüden tablet ekranına geç (PIN tanımlı → doğrudan geçer)
  await page.goto(`${BASE}/panel`);
  await page.getByRole("button", { name: "Tablet ekranına geç" }).click();
  await expect(page).toHaveURL(/\/panel\/gunluk$/);

  // Tablet modunda sadece Panel menüsü, sahip sayfaları kilit ekranına gider
  await expect(page.locator("header nav").getByRole("link")).toHaveCount(1);
  await page.goto(`${BASE}/panel/randevu`);
  await expect(page).toHaveURL(/\/panel\/kilit$/);
  await page.goto(`${BASE}/panel`);
  await expect(page).toHaveURL(/\/panel\/gunluk$/);

  // Tablet ekranından çık: PIN sorar; yanlış PIN reddedilir, doğrusu çıkarır
  await page.getByRole("button", { name: "Tablet ekranından çık" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Sahip PIN'i").fill("0000");
  await dialog.getByRole("button", { name: "Çık" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("PIN hatalı.");
  await dialog.getByLabel("Sahip PIN'i").fill(PIN);
  await dialog.getByRole("button", { name: "Çık" }).click();
  await expect(page).toHaveURL(/\/panel$/);
  await expect(page.locator("header nav").getByRole("link")).toHaveCount(5);
  await expect(page.getByRole("button", { name: "Tablet ekranına geç" })).toBeVisible();
});
