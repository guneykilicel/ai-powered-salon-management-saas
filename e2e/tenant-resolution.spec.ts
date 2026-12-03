import { test, expect } from "@playwright/test";

// proxy.ts'in Host header'ına göre farklı salonları doğru render ettiğini
// doğrular — bu mimarideki en yüksek riskli hata sınıfı (cross-tenant karışma).
test.describe("Multi-tenant host resolution", () => {
  test("test1 ve test2 farklı salon içeriği gösterir", async ({ page }) => {
    await page.goto("http://test1.localhost:3000/");
    await expect(page.getByText("Test Salon Bir").first()).toBeVisible();

    await page.goto("http://test2.localhost:3000/");
    await expect(page.getByText("Test Salon İki").first()).toBeVisible();
    await expect(page.getByText("Test Salon Bir")).toHaveCount(0);
  });

  test("bilinmeyen host platform ana sayfasına düşer", async ({ page }) => {
    const res = await page.goto("http://bilinmeyen-salon-xyz.localhost:3000/");
    expect(res?.status()).toBeLessThan(500);
  });
});
