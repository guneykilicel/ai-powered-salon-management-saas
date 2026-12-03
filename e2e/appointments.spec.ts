import { test, expect as baseExpect, type Page } from "@playwright/test";
import { SALON_ADMIN_EMAIL, salonAdminPassword } from "./credentials";

const expect = baseExpect.configure({ timeout: 60_000 });
test.setTimeout(300_000);

const ADMIN_EMAIL = SALON_ADMIN_EMAIL;
const ADMIN_PASSWORD = salonAdminPassword();
const BASE = "http://test1.localhost:3000";

// İstanbul'a göre yarından itibaren ilk Pazar olmayan gün (varsayılan
// çalışma saatlerinde Pazar kapalı).
function nextWorkday(): string {
  const d = new Date(Date.now() + 3 * 3600_000);
  do d.setUTCDate(d.getUTCDate() + 1);
  while (d.getUTCDay() === 0);
  return d.toISOString().slice(0, 10);
}

async function newAppointment(
  page: Page,
  opts: { day: string; client: string; phone?: string; employee: string | null; slot?: string; manualTime?: string },
) {
  await page.goto(`${BASE}/panel/gunluk/randevular/yeni?gun=${opts.day}`);
  await page.getByPlaceholder("veya yeni müşteri: Ad Soyad").fill(opts.client);
  if (opts.phone) await page.getByPlaceholder("Telefon", { exact: true }).fill(opts.phone);
  await page.getByRole("button", { name: "Kesim", exact: true }).click();
  await page.getByRole("button", { name: opts.employee ?? "Fark etmez", exact: true }).click();
  if (opts.slot) await page.getByRole("button", { name: opts.slot, exact: true }).click();
  if (opts.manualTime) await page.locator('input[type="time"]').fill(opts.manualTime);
  await page.getByRole("button", { name: /Randevuyu kaydet/ }).click();
}

test("manuel randevu, çakışma engeli, fark etmez ataması, randevudan adisyon", async ({ page }) => {
  const ts = Date.now();
  const empA = `E2E Çalışan A${ts}`;
  const empB = `E2E Çalışan B${ts}`;
  const day = nextWorkday();

  await page.goto(`${BASE}/panel/giris`);
  await page.getByLabel("E-posta").fill(ADMIN_EMAIL);
  await page.getByLabel("Şifre").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page).toHaveURL(/\/panel$/);

  await page.goto(`${BASE}/panel/yonetim/calisanlar`);
  for (const name of [empA, empB]) {
    const form = page.locator("form").filter({ hasText: "Yeni Çalışan" });
    await form.locator('input[name="full_name"]').fill(name);
    await form.getByRole("button", { name: "Ekle" }).click();
    await expect(page.locator(`input[name="full_name"][value="${name}"]`)).toBeVisible();
  }

  // 1) A'ya 10:00 — boş saat butonundan
  await newAppointment(page, { day, client: `E2E Müşteri R1 ${ts}`, phone: `0555${String(ts).slice(-7)}`, employee: empA, slot: "10:00" });
  await expect(page).toHaveURL(new RegExp(`/panel/gunluk/randevular\\?gun=${day}`));
  const colA = page.locator(`[data-employee="${empA}"]`);
  await expect(colA).toContainText(`E2E Müşteri R1 ${ts}`);

  // 2) A için 10:00 artık boş saatlerde yok; elle yazılırsa reddedilir
  await page.goto(`${BASE}/panel/gunluk/randevular/yeni?gun=${day}`);
  await page.getByRole("button", { name: "Kesim", exact: true }).click();
  await page.getByRole("button", { name: empA, exact: true }).click();
  await expect(page.getByRole("button", { name: "10:30", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "10:00", exact: true })).toHaveCount(0);
  await newAppointment(page, { day, client: `E2E Müşteri R2 ${ts}`, employee: empA, manualTime: "10:00" });
  await expect(page.getByText("Çalışanın bu saatte başka randevusu var.")).toBeVisible();

  // 3) "Fark etmez" 10:00 → boş olan bir çalışana (A dolu, A olamaz) atanır
  await newAppointment(page, { day, client: `E2E Müşteri R3 ${ts}`, employee: null, manualTime: "10:00" });
  await expect(page).toHaveURL(/\/panel\/gunluk\/randevular\?gun=/);
  await expect(colA).not.toContainText(`E2E Müşteri R3 ${ts}`);
  await expect(page.getByText(`E2E Müşteri R3 ${ts}`)).toBeVisible();

  // 4) Gelmedi → Geri al
  const r1 = page.locator("div.rounded-xl").filter({ hasText: `E2E Müşteri R1 ${ts}` }).last();
  await r1.getByRole("button", { name: "Gelmedi" }).click();
  await expect(r1).toContainText("Gelmedi");
  await r1.getByRole("button", { name: "Geri al" }).click();
  await expect(r1).toContainText("Bekliyor");

  // 5) Bugün için randevu → Bugün ekranında görünür → dokununca adisyon açılır
  const today = new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10);
  await newAppointment(page, { day: today, client: `E2E Müşteri Bugün ${ts}`, employee: empB, manualTime: "23:30" });
  await expect(page).toHaveURL(/\/panel\/gunluk\/randevular\?gun=/);
  await page.goto(`${BASE}/panel/gunluk`);
  await page.getByRole("button", { name: new RegExp(`E2E Müşteri Bugün ${ts}`) }).click();
  await expect(page).toHaveURL(/\/panel\/gunluk\/adisyon\//);
  await expect(page.getByRole("heading", { name: `E2E Müşteri Bugün ${ts}` })).toBeVisible();
});
