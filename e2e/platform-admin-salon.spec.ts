import { test, expect } from "@playwright/test";
import { PLATFORM_ADMIN_EMAIL, platformAdminPassword } from "./credentials";

// Faz 9'da oluşturulan platform admin test hesabı.
const ADMIN_EMAIL = PLATFORM_ADMIN_EMAIL;
const ADMIN_PASSWORD = platformAdminPassword();

test("platform admin salon oluşturunca subdomain çalışır hale geliyor", async ({ page }) => {
  await page.goto("http://localhost:3000/admin/giris");
  await page.getByLabel("E-posta").fill(ADMIN_EMAIL);
  await page.getByLabel("Şifre").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  const slug = `e2e-salon-${Date.now()}`;
  await page.goto("http://localhost:3000/admin/salons/new");
  await page.getByLabel("Salon Adı").fill("E2E Test Salonu");
  await page.getByLabel("Slug (subdomain)").fill(slug);
  await page.getByLabel("Şablon").selectOption("luxury-noir");
  await page.getByRole("button", { name: "Salonu Oluştur" }).click();

  await expect(page).toHaveURL(/\/admin\/salons\/[0-9a-f-]+$/);
  await expect(page.getByText(`${slug} · luxury-noir`)).toBeVisible();

  // Yeni salon varsayılan olarak "trial" — anon istemci sadece "active" olanları
  // görebiliyor (RLS), o yüzden subdomain'in çalışması için durumu güncellemek gerekiyor.
  // toHaveValue("active") burada yanıltıcı olurdu — selectOption zaten DOM'u
  // client-side değiştiriyor, Server Action'ın gerçekten dönüşünü beklemiyor.
  await page.getByLabel("Durum").selectOption("active");
  await Promise.all([
    page.waitForResponse(
      (res) => res.url().includes("/admin/salons/") && res.request().method() === "POST",
    ),
    page.getByRole("button", { name: "Güncelle" }).click(),
  ]);

  await page.goto(`http://${slug}.localhost:3000/`);
  // luxury-noir şablonu salon adını hem üst menüde hem hero başlığında
  // gösteriyor — .first() ile strict-mode çoklu eşleşme hatasından kaçınılıyor.
  await expect(page.getByText("E2E Test Salonu").first()).toBeVisible();
});
