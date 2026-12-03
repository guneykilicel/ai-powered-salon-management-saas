// Sunucudaki günlük/telefon-bazlı kısıtlamanın client tarafındaki hafızası —
// gerçek kaynak her zaman sunucu (spin_wheel_public RPC), bu sadece "bugün
// zaten çevirdiniz" mesajını gereksiz bir istek yapmadan gösterebilmek için.
export function lastSpinStorageKey(salonId: string): string {
  return `wheel_last_spin_${salonId}`;
}

export function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function hasSpunToday(salonId: string): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(lastSpinStorageKey(salonId)) === todayStr();
}

export function markSpunToday(salonId: string): void {
  window.localStorage.setItem(lastSpinStorageKey(salonId), todayStr());
}
