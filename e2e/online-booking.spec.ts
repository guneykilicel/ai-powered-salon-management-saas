import { test, expect as baseExpect, type Page } from "@playwright/test";
import { SALON_ADMIN_EMAIL, salonAdminPassword } from "./credentials";

const expect = baseExpect.configure({ timeout: 60_000 });
test.setTimeout(300_000);

const ADMIN_EMAIL = SALON_ADMIN_EMAIL;
const ADMIN_PASSWORD = salonAdminPassword();
const BASE = "http://test1.localhost:3000";

// Kaydet'e basıp Server Action yanıtını bekler, sonra sayfayı tazeler —
// aksi halde reload kaydı yarıda kesebiliyor.
async function saveSettings(page: Page) {
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/panel/randevu")),
    page.getByRole("button", { name: "Kaydet" }).click(),
  ]);
  await page.reload();
}

async function login(page: Page) {
  await page.goto(`${BASE}/panel/giris`);
  await page.getByLabel("E-posta").fill(ADMIN_EMAIL);
  await page.getByLabel("Şifre").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page).toHaveURL(/\/panel$/);
}

// Gün çiplerinde 10:00'ı olan ilk günü seçer (Pazar kapalı, bugün geçmiş olabilir).
async function pickDayWith1000(page: Page) {
  const chips = page.locator("div.overflow-x-auto > button");
  const n = await chips.count();
  for (let i = 1; i < n; i++) {
    await chips.nth(i).click();
    const slot = page.getByRole("button", { name: "10:00", exact: true });
    try {
      await slot.waitFor({ timeout: 8000 });
      return (await chips.nth(i).innerText()).replace("\n", " ");
    } catch {
      /* bu gün kapalı ya da dolu */
    }
  }
  throw new Error("10:00 boş gün bulunamadı");
}

test("online randevu: siteden al, saat dolar, panelde görünür, kapatılınca sayfa kapanır", async ({ browser }) => {
  const ts = Date.now();
  const emp = `E2E Çalışan O${ts}`;
  const client = `E2E Müşteri Online ${ts}`;
  const admin = await browser.newPage();
  const visitor = await browser.newPage();
  // Site açılışta (bugün çevrilmediyse) çark dialogunu otomatik açıyor;
  // ziyaretçiyi "bugün çevirdi" sayarak bu testte dialogu devre dışı bırak.
  await visitor.addInitScript(() => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key: string) {
      return key.startsWith("wheel_last_spin_") ? new Date().toISOString().slice(0, 10) : original.call(this, key);
    };
  });

  // Hazırlık: online'a açık tek çalışan, online randevu açık
  await login(admin);
  await admin.goto(`${BASE}/panel/yonetim/calisanlar`);
  const form = admin.locator("form").filter({ hasText: "Yeni Çalışan" });
  await form.locator('input[name="full_name"]').fill(emp);
  await form.getByRole("button", { name: "Ekle" }).click();
  await expect(admin.locator(`input[name="full_name"][value="${emp}"]`)).toBeVisible();
  await admin.goto(`${BASE}/panel/randevu`);
  await admin.locator('input[name="online_enabled"]').check();
  await saveSettings(admin);
  await expect(admin.locator('input[name="online_enabled"]')).toBeChecked();

  // Ziyaretçi: siteden "Randevu Al"
  await visitor.goto(`${BASE}/`);
  await visitor.getByRole("link", { name: /Randevu/ }).first().click();
  await expect(visitor).toHaveURL(/\/randevu$/);
  await visitor.getByRole("button", { name: /^Kesim/ }).click();
  if (await visitor.getByRole("button", { name: "Fark etmez" }).count()) {
    await visitor.getByRole("button", { name: emp }).click();
  }
  await pickDayWith1000(visitor);
  await visitor.getByRole("button", { name: "10:00", exact: true }).click();
  await visitor.getByPlaceholder("Ad Soyad").fill(client);
  await visitor.getByPlaceholder(/Telefon/).fill(`0544${String(ts).slice(-7)}`);
  await visitor.getByRole("button", { name: /Randevu al/ }).click();
  await expect(visitor.getByText("Randevunuz alındı")).toBeVisible();

  // Aynı gün tekrar bakınca 10:00 artık yok
  await visitor.goto(`${BASE}/randevu`);
  await visitor.getByRole("button", { name: /^Kesim/ }).click();
  if (await visitor.getByRole("button", { name: "Fark etmez" }).count()) {
    await visitor.getByRole("button", { name: emp }).click();
  }
  const chosenDayLabel = await (async () => {
    const chips = visitor.locator("div.overflow-x-auto > button");
    const n = await chips.count();
    for (let i = 1; i < n; i++) {
      await chips.nth(i).click();
      await visitor.waitForTimeout(1500);
      if (await visitor.getByRole("button", { name: "10:30", exact: true }).count()) {
        return (await chips.nth(i).innerText()).replace("\n", " ");
      }
    }
    return null;
  })();
  expect(chosenDayLabel).not.toBeNull();
  await expect(visitor.getByRole("button", { name: "10:00", exact: true })).toHaveCount(0);

  // Panelde haftalık görünümde "Online" kaynaklı randevu görünür
  await admin.goto(`${BASE}/panel/gunluk/randevular?gorunum=hafta`);
  const card = admin.locator("div.rounded-xl").filter({ hasText: client }).last();
  await expect(card).toContainText("Online");
  await expect(card).toContainText("10:00");

  // Online randevuyu kapat → sayfa kapalı, sitedeki link gizli
  await admin.goto(`${BASE}/panel/randevu`);
  await admin.locator('input[name="online_enabled"]').uncheck();
  await saveSettings(admin);
  await expect(admin.locator('input[name="online_enabled"]')).not.toBeChecked();
  await visitor.goto(`${BASE}/randevu`);
  await expect(visitor.getByText("Şu an online randevu alınmıyor")).toBeVisible();

  // Tekrar aç (diğer testler için)
  await admin.locator('input[name="online_enabled"]').check();
  await saveSettings(admin);
  await expect(admin.locator('input[name="online_enabled"]')).toBeChecked();
});
