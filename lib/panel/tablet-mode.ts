import { cookies } from "next/headers";
import { signValue, verifySignedValue } from "@/lib/panel/signed-cookie";

const TABLET_COOKIE = "panel_tablet";
const UNLOCK_COOKIE = "panel_unlock";
export const UNLOCK_MINUTES = 15;

export type PanelAccess = {
  tabletMode: boolean;
  // Tablet modunda sahip PIN'i ile geçici kilit açılmışsa true. Tablet modu
  // kapalıyken her zaman true (cihaz salon sahibinin kendi cihazı sayılır).
  ownerUnlocked: boolean;
};

export async function getPanelAccess(salonId: string): Promise<PanelAccess> {
  const store = await cookies();
  const tablet = verifySignedValue(store.get(TABLET_COOKIE)?.value) === salonId;
  if (!tablet) return { tabletMode: false, ownerUnlocked: true };

  const unlock = verifySignedValue(store.get(UNLOCK_COOKIE)?.value);
  const [unlockSalon, exp] = (unlock ?? "").split(":");
  const unlocked = unlockSalon === salonId && Number(exp) > Date.now();
  return { tabletMode: true, ownerUnlocked: unlocked };
}

const baseOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

// Aşağıdakiler yalnızca Server Action içinden çağrılmalı (cookie yazımı).
export async function setTabletMode(salonId: string) {
  const store = await cookies();
  store.set(TABLET_COOKIE, signValue(salonId), { ...baseOptions, maxAge: 60 * 60 * 24 * 365 });
  store.delete(UNLOCK_COOKIE);
}

export async function clearTabletMode() {
  const store = await cookies();
  store.delete(TABLET_COOKIE);
  store.delete(UNLOCK_COOKIE);
}

export async function setOwnerUnlock(salonId: string) {
  const store = await cookies();
  const exp = Date.now() + UNLOCK_MINUTES * 60 * 1000;
  store.set(UNLOCK_COOKIE, signValue(`${salonId}:${exp}`), {
    ...baseOptions,
    maxAge: UNLOCK_MINUTES * 60,
  });
}

export async function clearOwnerUnlock() {
  const store = await cookies();
  store.delete(UNLOCK_COOKIE);
}
