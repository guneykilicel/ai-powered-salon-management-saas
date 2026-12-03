import fs from "node:fs";

// Test hesaplarının şifreleri repoda tutulmaz: .env.local (ya da ortam
// değişkenleri) içindeki E2E_* değerlerinden okunur. Bkz. .env.local.example.
function readEnvLocal(): Record<string, string> {
  try {
    return Object.fromEntries(
      fs
        .readFileSync(".env.local", "utf8")
        .split(/\r?\n/)
        .map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/))
        .filter((m): m is RegExpMatchArray => m !== null)
        .map((m) => [m[1], m[2].trim().replace(/^["']|["']$/g, "")]),
    );
  } catch {
    return {};
  }
}

const fileEnv = readEnvLocal();

function required(name: string): string {
  const value = process.env[name] ?? fileEnv[name];
  if (!value) throw new Error(`${name} tanımlı değil (.env.local ya da ortam değişkeni)`);
  return value;
}

export const SALON_ADMIN_EMAIL = process.env.E2E_SALON_ADMIN_EMAIL ?? fileEnv.E2E_SALON_ADMIN_EMAIL ?? "faz8-admin@kuaforapp.example";
export const PLATFORM_ADMIN_EMAIL =
  process.env.E2E_PLATFORM_ADMIN_EMAIL ?? fileEnv.E2E_PLATFORM_ADMIN_EMAIL ?? "e2e-platform-admin@kuaforapp.example";
export const salonAdminPassword = () => required("E2E_SALON_ADMIN_PASSWORD");
export const platformAdminPassword = () => required("E2E_PLATFORM_ADMIN_PASSWORD");
export const ownerPin = () => required("E2E_OWNER_PIN");
