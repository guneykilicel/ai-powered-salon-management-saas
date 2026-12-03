import {
  Anton,
  Archivo,
  Cormorant_Garamond,
  DM_Sans,
  Fraunces,
  Jost,
  Unbounded,
} from "next/font/google";

// Şablonlara özel yazı tipleri. Beş şablon aynı kayıtta (registry) yüklendiği
// için önceden yükleme (preload) kapalı — tarayıcı yalnızca o sayfada gerçekten
// kullanılan yüzü indirir. latin-ext: ş, ğ, ı, İ. (next/font argümanları düz
// nesne olmak zorunda; ortak ayarlar spread ile paylaşılamıyor.)

export const cormorant = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  preload: false,
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});
export const jost = Jost({ subsets: ["latin", "latin-ext"], display: "swap", preload: false, weight: ["400", "500"] });

export const anton = Anton({ subsets: ["latin", "latin-ext"], display: "swap", preload: false, weight: "400" });
export const archivo = Archivo({ subsets: ["latin", "latin-ext"], display: "swap", preload: false, axes: ["wdth"] });

export const unbounded = Unbounded({ subsets: ["latin", "latin-ext"], display: "swap", preload: false, weight: ["500", "700", "900"] });
export const dmSans = DM_Sans({ subsets: ["latin", "latin-ext"], display: "swap", preload: false, weight: ["400", "500", "700"] });

export const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  preload: false,
  axes: ["SOFT", "opsz"],
  style: ["normal", "italic"],
});
