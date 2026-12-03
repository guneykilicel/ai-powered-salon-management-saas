import { test, expect } from "@playwright/test";

// Çark artık girişsiz/herkese açık — site açıldığında otomatik bir dialog
// olarak gelir (o gün henüz çevrilmemişse), ad-soyad + telefonla çevriliyor,
// aynı telefon aynı gün ikinci kez çeviremiyor (dedup telefon bazlı, hesap
// bazlı değil — bkz. supabase/migrations/0006_public_phone_wheel.sql).
// Zaten çevrilmişse dialog otomatik açılmaz ama navbar'daki "Çark"
// butonuyla her zaman açılabilir — o durumda geri sayım gösterilir.
function randomTrPhoneDigits(): string {
  const rand = () => Math.floor(Math.random() * 10);
  return "5" + Array.from({ length: 9 }, rand).join("");
}

test("çark site açıldığında dialog olarak geliyor, çevrilince aynı gün tekrar çeviremiyor", async ({
  page,
  browser,
}) => {
  const phoneDigits = randomTrPhoneDigits();

  await page.goto("http://test1.localhost:3000/");

  // Henüz o gün çevrilmediği için dialog otomatik açılmış olmalı.
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  await dialog.getByPlaceholder("Ad Soyad").fill("E2E Test Kullanıcı");
  await dialog.getByPlaceholder("532 123 45 67").fill(phoneDigits);

  const spinButton = dialog.getByRole("button", { name: "Çevir" });
  await expect(spinButton).toBeEnabled();
  await spinButton.click();

  // Çevirme animasyonu ~4sn — sonuç metni bekleniyor.
  await expect(dialog.getByText(/kazandınız|olmadı|Bu sefer/)).toBeVisible({
    timeout: 8000,
  });

  await dialog.getByRole("button", { name: "Kapat" }).click();
  await expect(dialog).toBeHidden();

  // Aynı tarayıcı, sayfa yenilenince: bugün zaten çevrildiği için dialog
  // otomatik açılmamalı, ama navbar'dan tekrar açılabilmeli — açıldığında
  // geri sayım (form değil) gösterilmeli.
  await page.reload();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("button", { name: /Çark/ }).first().click();
  const reopened = page.getByRole("dialog");
  await expect(reopened.getByText("Bugün için çevirme hakkınızı kullandınız.")).toBeVisible();

  // Tamamen ayrı bir tarayıcı bağlamı (localStorage yok) ile AYNI telefonu
  // tekrar denemek — sunucu tarafındaki günlük/telefon-bazlı kısıtlama da
  // (client-side hafızadan bağımsız olarak) reddetmeli. Bu context'te henüz
  // hiç çevrilmediği için dialog yine otomatik açılır.
  const freshContext = await browser.newContext();
  const freshPage = await freshContext.newPage();
  await freshPage.goto("http://test1.localhost:3000/");
  const freshDialog = freshPage.getByRole("dialog");
  await expect(freshDialog).toBeVisible();
  await freshDialog.getByPlaceholder("Ad Soyad").fill("E2E Test Kullanıcı 2");
  await freshDialog.getByPlaceholder("532 123 45 67").fill(phoneDigits);
  await freshDialog.getByRole("button", { name: "Çevir" }).click();
  await expect(
    freshDialog.getByText("Bugün için çevirme hakkınızı kullandınız."),
  ).toBeVisible({ timeout: 8000 });
  await freshContext.close();
});
