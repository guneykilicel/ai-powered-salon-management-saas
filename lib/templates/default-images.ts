// Şablonlar boş açılmasın diye Vercel Blob'a yüklenmiş, ücretsiz lisanslı
// (Wikimedia Commons; CC0/CC BY/CC BY-SA, ticari kullanım serbest) örnek
// görseller. Yeni salon oluşturulduğunda template_id'ye göre bunlardan
// seçilenler site_content'e önceden doldurulur — salon sahibi panelden
// istediği zaman kendi görseliyle değiştirebilir/kaldırabilir.
const BLOB_BASE = "https://5fgqpdthsef1efzf.public.blob.vercel-storage.com/defaults";

export const DEFAULT_IMAGES = {
  heroSalonInterior1: `${BLOB_BASE}/hero-salon-interior-1-YZmyUS2LSZxoQfNpvfcYts21rM5gOy.jpg`,
  heroSalonInterior2: `${BLOB_BASE}/hero-salon-interior-2-8A7RGLWcVgIb33rXkHaRPzyIyVeTMD.jpg`,
  heroBarbershop1: `${BLOB_BASE}/hero-barbershop-1-x7sn5Lkkr0XaK7bNqm7cw9S7jg6F86.jpg`,
  aboutHairdresserCutting1: `${BLOB_BASE}/about-hairdresser-cutting-1-ocYmfCupKutpFd3z19UII696lzMWKi.jpg`,
  aboutCuttingHaircuts2: `${BLOB_BASE}/about-cutting-haircuts-2-7wuuD0PHz6jdzEZcRaLzXLxvtK8u09.jpg`,
  gallerySalonSinks: `${BLOB_BASE}/gallery-salon-sinks-G8to5nQT0n8V0tdneOprZzQh0eSlBI.jpg`,
  gallerySpa1: `${BLOB_BASE}/gallery-spa-1-3vv4Yzr1a7yxKxCon92omRG7BKrR8y.jpg`,
  gallerySpa2: `${BLOB_BASE}/gallery-spa-2-pCvfV6s2np7MHQjv4AZ6PavattCOen.jpg`,
  galleryNailSalon: `${BLOB_BASE}/gallery-nail-salon-j850xyPBXrUJuq5hCfHsyCHEgOMffz.jpg`,
} as const;
