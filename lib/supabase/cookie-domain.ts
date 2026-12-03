// Server ve browser client'ların cookieOptions.domain için AYNI değeri
// üretmesi zorunlu (aksi halde oturum bir tarafta yazılıp diğerinde
// okunamaz) — bu yüzden tek bir yerden paylaşılıyor. Kök domain
// {slug}.{root}'a self-servis kayıt sonrası yönlendirme yapabilmek için
// oturumun tüm alt alan adları arasında paylaşılması gerekiyor.
//
// "localhost" Public Suffix List'te yer alıyor — Chromium, bir alt alan
// adından (örn. test1.localhost) ".localhost" için domain cookie set
// etmeyi SESSİZCE reddediyor (bkz. document.cookie ile doğrulandı: alt
// alan adında çalışan bu atama hiçbir etki yaratmıyor). Bu yüzden yerel
// geliştirmede domain paylaşımı UYGULANMIYOR — mevcut salon admin'in
// kendi alt alan adında doğrudan giriş yapma akışı (panel/giris) bu
// olmadan da çalışıyor, paylaşım devrede olsaydı tam tersine kırılırdı.
// Gerçek prod kök domaininde (örn. igncreative.com) bu bir public suffix
// olmadığı için paylaşım normal şekilde çalışır — kısıtlama sadece
// "localhost" özel durumuna özgü.
export function getSharedCookieDomain(): string | undefined {
  const rootDomain = process.env.NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN;
  if (!rootDomain) return undefined;

  // Cookie Domain'i port içeremez.
  const host = rootDomain.split(":")[0];
  if (host === "localhost") return undefined;

  return `.${host}`;
}
