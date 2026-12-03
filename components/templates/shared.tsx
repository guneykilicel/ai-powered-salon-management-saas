import Image from "next/image";
import type { SiteContent } from "@/lib/content/schema";

// logoUrl varsa görsel, yoksa salon adını metin olarak gösterir — her
// template kendi header tipografisiyle className'i geçirir.
export function SiteLogo({
  logoUrl,
  salonName,
  className,
}: {
  logoUrl: string | null;
  salonName: string;
  className?: string;
}) {
  if (logoUrl) {
    return (
      <Image
        src={logoUrl}
        alt={salonName}
        width={160}
        height={40}
        className="h-8 w-auto object-contain"
        unoptimized
      />
    );
  }
  return <span className={className}>{salonName}</span>;
}

export function WorkingHoursList({
  hours,
  className,
}: {
  hours: SiteContent["contact"]["working_hours"];
  className?: string;
}) {
  if (!hours || hours.length === 0) return null;
  return (
    <ul className={className}>
      {hours.map((h) => (
        <li key={h.day} className="flex justify-between gap-8">
          <span>{h.day}</span>
          <span>{h.hours}</span>
        </li>
      ))}
    </ul>
  );
}

export function ContactLines({ contact }: { contact: SiteContent["contact"] }) {
  return (
    <div className="space-y-1">
      {contact.address && <p>{contact.address}</p>}
      {contact.phone && <p>{contact.phone}</p>}
      {contact.instagram && <p>@{contact.instagram.replace(/^@/, "")}</p>}
    </div>
  );
}

// Aşağıdaki 4 bileşen (Stats/Testimonials/Team/BeforeAfter) 5 şablonun da
// ortak kullandığı, boşsa gizlenen yeni içerik bölümleri. Döngü/koşul mantığı
// burada tek yerde toplanıyor; her şablon kendi tipografi/renk dilini
// className prop'larıyla veriyor, böylece görsel kimlik farklılaşmaya devam
// ediyor.

export function StatsStrip({
  stats,
  className,
  valueClassName,
  labelClassName,
}: {
  stats: SiteContent["stats"]["items"];
  className?: string;
  valueClassName?: string;
  labelClassName?: string;
}) {
  if (stats.length === 0) return null;
  return (
    <div className={className}>
      {stats.map((s) => (
        <div key={`${s.value}-${s.label}`} className="text-center">
          <div className={valueClassName}>{s.value}</div>
          <div className={labelClassName}>{s.label}</div>
        </div>
      ))}
    </div>
  );
}

export function TestimonialsList({
  testimonials,
  className,
  cardClassName,
  quoteClassName,
  nameClassName,
}: {
  testimonials: SiteContent["testimonials"]["items"];
  className?: string;
  cardClassName?: string;
  quoteClassName?: string;
  nameClassName?: string;
}) {
  if (testimonials.length === 0) return null;
  return (
    <div className={className}>
      {testimonials.map((t) => (
        <div key={`${t.name}-${t.quote}`} className={cardClassName}>
          <p className={quoteClassName}>&ldquo;{t.quote}&rdquo;</p>
          <p className={nameClassName}>
            {t.name}
            {t.rating && <span> · {"★".repeat(t.rating)}</span>}
          </p>
        </div>
      ))}
    </div>
  );
}

export function TeamGrid({
  team,
  className,
  cardClassName,
  imageClassName,
  nameClassName,
  roleClassName,
}: {
  team: SiteContent["team"]["items"];
  className?: string;
  cardClassName?: string;
  imageClassName?: string;
  nameClassName?: string;
  roleClassName?: string;
}) {
  if (team.length === 0) return null;
  return (
    <div className={className}>
      {team.map((member) => (
        <div key={member.name} className={cardClassName}>
          {member.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={member.image_url} alt="" className={imageClassName} />
          )}
          <p className={nameClassName}>{member.name}</p>
          {member.role && <p className={roleClassName}>{member.role}</p>}
        </div>
      ))}
    </div>
  );
}

export function BeforeAfterGrid({
  beforeAfter,
  className,
  itemClassName,
  imageWrapClassName,
  imageClassName,
  captionClassName,
}: {
  beforeAfter: SiteContent["before_after"]["items"];
  className?: string;
  itemClassName?: string;
  imageWrapClassName?: string;
  imageClassName?: string;
  captionClassName?: string;
}) {
  if (beforeAfter.length === 0) return null;
  return (
    <div className={className}>
      {beforeAfter.map((item) => (
        <div key={`${item.before_url}-${item.after_url}`} className={itemClassName}>
          <div className={imageWrapClassName}>
            {/* eslint-disable @next/next/no-img-element */}
            <img src={item.before_url} alt="Önce" className={imageClassName} />
            <img src={item.after_url} alt="Sonra" className={imageClassName} />
            {/* eslint-enable @next/next/no-img-element */}
          </div>
          {item.caption && <p className={captionClassName}>{item.caption}</p>}
        </div>
      ))}
    </div>
  );
}
