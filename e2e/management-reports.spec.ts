import { test, expect as baseExpect, type Page } from "@playwright/test";
import { SALON_ADMIN_EMAIL, salonAdminPassword } from "./credentials";

const expect = baseExpect.configure({ timeout: 60_000 });
test.setTimeout(300_000);

const ADMIN_EMAIL = SALON_ADMIN_EMAIL;
const ADMIN_PASSWORD = salonAdminPassword();
const BASE = "http://test1.localhost:3000";

async function paidVisit(page: Page, opts: { client: string; employee: string; items: { service: string; price?: string }[]; paid: string }) {
  await page.goto(`${BASE}/panel/gunluk`);
  await page.locator('input[name="full_name"]').fill(opts.client);
  await page.getByRole("button", { name: "Yeni müşteri" }).click();
  await expect(page).toHaveURL(/\/panel\/gunluk\/adisyon\//);
  for (const item of opts.items) {
    await page.getByRole("button", { name: new RegExp(`^${item.service}`) }).click();
    if (await page.getByRole("button", { name: opts.employee }).count()) {
      await page.getByRole("button", { name: opts.employee }).click();
    }
    if (item.price) {
      await page.getByPlaceholder(/Fiyat|başka fiyat/).fill(item.price);
      await page.getByRole("button", { name: "Ekle", exact: true }).click();
    } else {
      await page.getByRole("button", { name: /Sistem fiyatı/ }).click();
    }
    await expect(page.getByText(`${item.service} eklendi`)).toBeVisible();
  }
  await page.getByRole("link", { name: /Kasaya geç/ }).click();
  await page.locator('input[name="paid_total"]').fill(opts.paid);
  await page.getByRole("button", { name: "İşlem tamamlandı" }).click();
  await expect(page).toHaveURL(/\/panel\/gunluk\/kasa\?paid=/);
}

test("giderler, özet ve raporlar (gelir + indirim raporu)", async ({ page }) => {
  const ts = Date.now();
  const emp = `E2E Çalışan R${ts}`;
  const c1 = `E2E Müşteri İndirimli ${ts}`;
  const c2 = `E2E Müşteri Tam ${ts}`;

  await page.goto(`${BASE}/panel/giris`);
  await page.getByLabel("E-posta").fill(ADMIN_EMAIL);
  await page.getByLabel("Şifre").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page).toHaveURL(/\/panel$/);

  // Hazırlık: Kesim 450, Fön 300 sistem fiyatı; maaşlı çalışan
  await page.goto(`${BASE}/panel/randevu/islemler`);
  for (const [name, price] of [["Kesim", "450"], ["Fön", "300"]]) {
    const row = page.locator("form").filter({ has: page.locator(`input[name="name"][value="${name}"]`) });
    await row.locator('input[name="default_price"]').fill(price);
    await row.getByRole("button", { name: "Kaydet" }).click();
    await expect(row.locator('input[name="default_price"]')).toHaveValue(price);
  }
  await page.goto(`${BASE}/panel/yonetim/calisanlar`);
  const form = page.locator("form").filter({ hasText: "Yeni Çalışan" });
  await form.locator('input[name="full_name"]').fill(emp);
  await form.locator('input[name="monthly_salary"]').fill("20000");
  await form.getByRole("button", { name: "Ekle" }).click();
  await expect(page.locator(`input[name="full_name"][value="${emp}"]`)).toBeVisible();

  // Giderler: maaş satırı + kira
  await page.goto(`${BASE}/panel/yonetim/giderler`);
  await page.getByRole("button", { name: "Eksik çalışan maaşlarını bu aya ekle" }).click();
  await expect(page.locator(`input[name="label"][value="${emp}"]`)).toBeVisible();
  const add = page.locator("form").filter({ hasText: "Gider ekle" });
  await add.locator('select[name="category"]').selectOption("kira");
  await add.locator('input[name="label"]').fill(`E2E Kira ${ts}`);
  await add.locator('input[name="amount"]').fill("30.000");
  await add.getByRole("button", { name: "Gider ekle" }).click();
  await expect(page.locator(`input[name="label"][value="E2E Kira ${ts}"]`)).toBeVisible();

  // İki ödeme: (Kesim 450→400 + Fön 300) kasada 600; (Fön 300) tam ödeme
  await paidVisit(page, { client: c1, employee: emp, items: [{ service: "Kesim", price: "400" }, { service: "Fön" }], paid: "600" });
  await paidVisit(page, { client: c2, employee: emp, items: [{ service: "Fön" }], paid: "300" });

  // Raporlar: indirim satırları
  await page.goto(`${BASE}/panel/yonetim/raporlar`);
  const r1 = page.locator("tr").filter({ hasText: c1 });
  // Sistem 750 · Çalışan 700 · Kasa 600 · Çalışan ind. 50 · Kasa ind. 100 · Toplam 150
  await expect(r1).toContainText("₺750");
  await expect(r1).toContainText("₺700");
  await expect(r1).toContainText("₺600");
  await expect(r1).toContainText("₺50");
  await expect(r1).toContainText("₺150");
  const r2 = page.locator("tr").filter({ hasText: c2 });
  await expect(r2).toContainText("₺300");
  await expect(page.getByRole("img", { name: "Günlük gelir grafiği" })).toBeVisible();
  await expect(page.getByText(/Çalışana göre/)).toBeVisible();
  await expect(page.locator("li").filter({ hasText: `${emp} · 3 işlem` })).toContainText("₺1.000");

  // Özet: gider kategorileri ve kartlar
  await page.goto(`${BASE}/panel/yonetim`);
  await expect(page.getByText("Aylık gider (gereken para)")).toBeVisible();
  await expect(page.getByText("Gelen para")).toBeVisible();
  await expect(page.locator("li").filter({ hasText: "Kira" })).toBeVisible();
  await expect(page.locator("li").filter({ hasText: "Çalışan Maaşları" })).toBeVisible();

  // Geçmiş aya gidilebilir
  await page.getByRole("link", { name: "Önceki ay" }).click();
  await expect(page).toHaveURL(/\/panel\/yonetim\?ay=\d{4}-\d{2}/);
  await expect(page.getByRole("link", { name: "Bu ay" })).toBeVisible();
});
