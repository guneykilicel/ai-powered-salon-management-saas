import { test, expect as baseExpect } from "@playwright/test";
import { SALON_ADMIN_EMAIL, salonAdminPassword } from "./credentials";

const expect = baseExpect.configure({ timeout: 60_000 });
test.setTimeout(300_000);

// Faz 8'de oluşturulan salon admin test hesabı.
const ADMIN_EMAIL = SALON_ADMIN_EMAIL;
const ADMIN_PASSWORD = salonAdminPassword();
const BASE = "http://test1.localhost:3000";

test("tablet akışı: müşteri → işlem (sistem fiyatı + PIN'li elle fiyat) → fiyat güncelle → kasada indirimli parçalı ödeme", async ({ page }) => {
  const ts = Date.now();
  const plainEmployee = `E2E Çalışan A${ts}`;
  const pinEmployee = `E2E Çalışan B${ts}`;
  const clientName = `E2E Müşteri ${ts}`;

  await page.goto(`${BASE}/panel/giris`);
  await page.getByLabel("E-posta").fill(ADMIN_EMAIL);
  await page.getByLabel("Şifre").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page).toHaveURL(/\/panel$/);

  // Hazırlık: Kesim sistem fiyatı 450, iki çalışan (biri PIN'li)
  await page.goto(`${BASE}/panel/randevu/islemler`);
  const kesim = page.locator("form").filter({ has: page.locator('input[name="name"][value="Kesim"]') });
  await kesim.locator('input[name="default_price"]').fill("450");
  await kesim.getByRole("button", { name: "Kaydet" }).click();
  await expect(kesim.locator('input[name="default_price"]')).toHaveValue("450");

  await page.goto(`${BASE}/panel/yonetim/calisanlar`);
  for (const [name, pin] of [[plainEmployee, ""], [pinEmployee, "1357"]]) {
    const form = page.locator("form").filter({ hasText: "Yeni Çalışan" });
    await form.locator('input[name="full_name"]').fill(name);
    if (pin) await form.locator('input[name="pin"]').fill(pin);
    await form.getByRole("button", { name: "Ekle" }).click();
    await expect(page.locator(`input[name="full_name"][value="${name}"]`)).toBeVisible();
  }

  // Randevusuz müşteri → adisyon
  await page.goto(`${BASE}/panel/gunluk`);
  await page.locator('input[name="full_name"]').fill(clientName);
  await page.locator('input[name="phone"]').fill(`0555 ${String(ts).slice(-7, -4)} ${String(ts).slice(-4, -2)} ${String(ts).slice(-2)}`);
  await page.getByRole("button", { name: "Yeni müşteri" }).click();
  await expect(page).toHaveURL(/\/panel\/gunluk\/adisyon\//);
  await expect(page.getByRole("heading", { name: clientName })).toBeVisible();

  // 1) Kesim — PIN'siz çalışan — sistem fiyatı butonu
  await page.getByRole("button", { name: /^Kesim/ }).click();
  await page.getByRole("button", { name: plainEmployee }).click();
  await page.getByRole("button", { name: /Sistem fiyatı/ }).click();
  await expect(page.getByText("Kesim eklendi")).toBeVisible();

  // 2) Fön — PIN'li çalışan — elle fiyat; önce yanlış PIN
  await page.getByRole("button", { name: /^Fön/ }).click();
  await page.getByRole("button", { name: pinEmployee }).click();
  await page.getByPlaceholder(/Fiyat|başka fiyat/).fill("250");
  await page.getByPlaceholder(`${pinEmployee} PIN'i`).fill("0000");
  await page.getByRole("button", { name: "Ekle", exact: true }).click();
  await expect(page.getByText("Çalışan PIN'i hatalı.")).toBeVisible();
  await page.getByPlaceholder(`${pinEmployee} PIN'i`).fill("1357");
  await page.getByRole("button", { name: "Ekle", exact: true }).click();
  await expect(page.getByText("Fön eklendi")).toBeVisible();

  // Kesim fiyatını 400'e güncelle (sistem 450 → çalışan indirimi 50)
  const kesimRow = page.locator("div.flex-wrap").filter({ hasText: "Kesim" }).filter({ has: page.locator('input[name="staff_price"]') });
  await kesimRow.locator('input[name="staff_price"]').fill("400");
  await kesimRow.getByRole("button", { name: "Güncelle" }).click();
  await expect(page.getByText("Toplam ₺650")).toBeVisible();

  // Kasa: 600 al (50 kasa indirimi), 200 nakit + 400 kart
  await page.getByRole("link", { name: /Kasaya geç/ }).click();
  await expect(page).toHaveURL(/\/panel\/gunluk\/kasa\//);
  await page.locator('input[name="paid_total"]').fill("600");
  await expect(page.getByText("Kasa indirimi: ₺50")).toBeVisible();
  await page.getByRole("button", { name: /Parçalı ödeme/ }).click();
  await page.getByPlaceholder("0").nth(0).fill("200");
  await page.getByPlaceholder("0").nth(1).fill("400");
  await page.getByRole("button", { name: "İşlem tamamlandı" }).click();

  await expect(page).toHaveURL(/\/panel\/gunluk\/kasa\?paid=/);
  await expect(page.getByText(`${clientName} — ₺600 ödeme alındı.`)).toBeVisible();
  await expect(page.locator("li").filter({ hasText: clientName })).toContainText("Nakit + Kart");

  // Müşteriler listesinde 1 ziyaret, ₺600 harcama
  await page.goto(`${BASE}/panel/gunluk/musteriler?q=${encodeURIComponent(clientName)}`);
  const row = page.locator("tr").filter({ hasText: clientName });
  await expect(row).toContainText("₺600");
});
