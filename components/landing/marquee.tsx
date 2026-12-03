// Platformun salona verdiği şeyler — her biri panelde gerçekten olan bir
// özellik. Sonsuz akan şerit: içerik iki kez basılıyor ve yarı yolda başa
// sarıyor; hareket azaltma tercihinde durur.
const FEATURES = [
  "Online randevu", "Tablet ekranı", "Adisyon", "Kasa", "Parçalı ödeme",
  "İndirim raporu", "Gider takibi", "Kâr / zarar", "Çalışan PIN'i",
  "Salon sitesi", "Kendi alan adın", "Çark",
];

function Row() {
  return (
    <div className="flex shrink-0 items-center">
      {FEATURES.map((s, i) => (
        <span key={s} className="flex items-center">
          <span
            className={
              i % 2 === 0
                ? "px-6 text-cream"
                : "px-6 text-transparent [-webkit-text-stroke:1.5px_var(--cream)]"
            }
          >
            {s}
          </span>
          <span className="size-[0.28em] shrink-0 rounded-full bg-flame" />
        </span>
      ))}
    </div>
  );
}

export function ServiceMarquee() {
  return (
    <section aria-label="Sistemde neler var" className="overflow-hidden bg-deep py-8 sm:py-10">
      <p className="sr-only">{FEATURES.join(", ")}</p>
      <div
        aria-hidden="true"
        className="flex w-max font-heading text-[clamp(2.6rem,7vw,6.5rem)] font-semibold leading-none tracking-tight motion-safe:animate-[marquee_48s_linear_infinite]"
      >
        <Row />
        <Row />
      </div>
    </section>
  );
}
