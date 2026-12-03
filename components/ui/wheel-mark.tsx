// Platformun imza motifi: haftalık çark özelliğine gönderme yapan, tek bir
// dilimi dolu bir daire. Panel/kayıt ekranlarının marka işareti olarak
// kullanılıyor — süs değil, ürünün asıl ayırt edici özelliğine (çark) işaret
// ediyor.
export function WheelMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="13.5" stroke="currentColor" strokeWidth="2" />
      <path d="M16 16 L16 2.5 A13.5 13.5 0 0 1 27.7 22.2 Z" fill="currentColor" />
      <circle cx="16" cy="16" r="2.25" fill="currentColor" />
    </svg>
  );
}
