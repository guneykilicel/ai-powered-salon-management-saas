import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteContentSchema, ThemeSchema } from "@/lib/content/schema";
import { updateSiteContent, updateSalonTemplate } from "@/lib/panel/actions";
import { TEMPLATE_CATALOG } from "@/lib/templates/catalog";
import { ImageUploadField } from "@/components/panel/image-upload-field";
import { GalleryUploadField } from "@/components/panel/gallery-upload-field";
import { TeamMembersField } from "@/components/panel/team-members-field";
import { BeforeAfterField } from "@/components/panel/before-after-field";
import { ActionToast } from "@/components/panel/action-toast";
import { Button } from "@/components/ui/button";

export default async function IcerikPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const supabase = await createClient();

  const { data: salon } = await supabase
    .from("salons")
    .select("id, template_id")
    .eq("slug", tenant)
    .maybeSingle();

  if (!salon) notFound();

  const { data: siteContent } = await supabase
    .from("site_content")
    .select("content, theme, logo_url")
    .eq("salon_id", salon.id)
    .maybeSingle();

  const content = SiteContentSchema.safeParse(siteContent?.content);
  const theme = ThemeSchema.safeParse(siteContent?.theme);
  const c = content.success ? content.data : null;
  const t = theme.success ? theme.data : null;

  const action = updateSiteContent.bind(null, salon.id, tenant);
  const templateAction = updateSalonTemplate.bind(null, salon.id, tenant);

  return (
    <div className="max-w-2xl space-y-8">
      <Suspense fallback={null}>
        <ActionToast savedMessage="İçerik kaydedildi" />
      </Suspense>
      <h1 className="font-heading text-2xl font-semibold tracking-tight">İçerik</h1>

      <form action={templateAction} className="space-y-4 border-b border-border pb-10">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Site Şablonu
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {TEMPLATE_CATALOG.map((t) => (
            <label
              key={t.key}
              className="flex cursor-pointer items-start gap-3 rounded-md border border-border p-4 has-[:checked]:border-primary"
            >
              <input
                type="radio"
                name="template_id"
                value={t.key}
                defaultChecked={salon.template_id === t.key}
                className="mt-1 accent-primary"
              />
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="size-4 rounded-full"
                    style={{ background: t.swatch }}
                  />
                  <span className="text-sm font-medium">{t.label}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t.designRef} — {t.description}
                </p>
              </div>
            </label>
          ))}
        </div>
        <Button type="submit">Kaydet</Button>
      </form>

      <form action={action} className="space-y-10">
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Hero
          </h2>
          <Field label="Başlık" name="hero_headline" defaultValue={c?.hero.headline} required />
          <Field label="Alt başlık" name="hero_subheadline" defaultValue={c?.hero.subheadline} />
          <Field label="Buton metni" name="hero_cta_label" defaultValue={c?.hero.cta_label ?? "Hizmetlerimiz"} />
          <ImageUploadField
            label="Görsel"
            name="hero_image_url"
            defaultValue={c?.hero.image_url}
            salonId={salon.id}
          />
          <TextArea
            label="Instagram/YouTube Video Linkleri (en fazla 4, her satıra bir link — görselin yanına eklenir, yerine geçmez. Lüks Prestijli'de yan yana, diğer şablonlarda gezilebilir bir carousel olarak gösterilir)"
            name="hero_video_urls"
            defaultValue={c?.hero.video_urls?.join("\n")}
          />
        </section>

        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Hakkımızda
          </h2>
          <Field label="Başlık" name="about_title" defaultValue={c?.about.title} required />
          <TextArea label="Metin" name="about_body" defaultValue={c?.about.body} required />
          <ImageUploadField
            label="Görsel"
            name="about_image_url"
            defaultValue={c?.about.image_url}
            salonId={salon.id}
          />
          <Field
            label="Video URL (Instagram/YouTube — girilirse görselin yerine gösterilir)"
            name="about_video_url"
            defaultValue={c?.about.video_url}
          />
        </section>

        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Galeri
          </h2>
          <Field label="Başlık" name="gallery_title" defaultValue={c?.gallery.title ?? "Galeri"} />
          <GalleryUploadField
            name="gallery_image_urls"
            defaultValue={c?.gallery.image_urls.join("\n")}
            salonId={salon.id}
          />
          <TextArea
            label="Video Linkleri (Instagram/YouTube, her satıra bir link)"
            name="gallery_video_urls"
            defaultValue={c?.gallery.video_urls?.join("\n")}
          />
        </section>

        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Öne Çıkan Rakamlar
          </h2>
          <TextArea
            label='Her satıra bir rakam, "Değer | Etiket" formatında — örn. "12+ | Yıl Deneyim"'
            name="stats_lines"
            defaultValue={c?.stats.items.map((s) => `${s.value} | ${s.label}`).join("\n")}
          />
        </section>

        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Müşteri Yorumları
          </h2>
          <Field
            label="Başlık"
            name="testimonials_title"
            defaultValue={c?.testimonials.title ?? "Müşteri Yorumları"}
          />
          <TextArea
            label='Her satıra bir yorum, "İsim | Yorum | Puan(opsiyonel, 1-5)" formatında — örn. "Ayşe K. | Harika bir deneyimdi! | 5"'
            name="testimonials_lines"
            defaultValue={c?.testimonials.items
              .map((t) => `${t.name} | ${t.quote}${t.rating ? ` | ${t.rating}` : ""}`)
              .join("\n")}
            rows={4}
          />
        </section>

        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Ekibimiz
          </h2>
          <Field label="Başlık" name="team_title" defaultValue={c?.team.title ?? "Ekibimiz"} />
          <TeamMembersField name="team_json" defaultValue={c?.team.items} salonId={salon.id} />
        </section>

        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Öncesi / Sonrası
          </h2>
          <Field
            label="Başlık"
            name="before_after_title"
            defaultValue={c?.before_after.title ?? "Öncesi / Sonrası"}
          />
          <BeforeAfterField
            name="before_after_json"
            defaultValue={c?.before_after.items}
            salonId={salon.id}
          />
        </section>

        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            İletişim
          </h2>
          <Field label="Adres" name="contact_address" defaultValue={c?.contact.address} required />
          <Field label="Telefon" name="contact_phone" defaultValue={c?.contact.phone} required />
          <Field label="WhatsApp" name="contact_whatsapp" defaultValue={c?.contact.whatsapp} />
          <Field label="Instagram" name="contact_instagram" defaultValue={c?.contact.instagram} />
          <Field label="Harita embed URL" name="contact_map_embed_url" defaultValue={c?.contact.map_embed_url} />
          <TextArea
            label='Çalışma saatleri (her satır "Gün: Saat" — örn. "Pazartesi: 09:00-18:00")'
            name="working_hours"
            defaultValue={c?.contact.working_hours.map((h) => `${h.day}: ${h.hours}`).join("\n")}
            rows={4}
          />
        </section>

        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Marka / Tema
          </h2>
          <ImageUploadField
            label="Logo"
            name="logo_url"
            defaultValue={siteContent?.logo_url ?? undefined}
            salonId={salon.id}
          />
          <div className="flex gap-4">
            <Field label="Ana renk" name="primary_color" type="color" defaultValue={t?.primary_color ?? "#18181b"} />
            <Field label="İkincil renk" name="secondary_color" type="color" defaultValue={t?.secondary_color ?? "#f4f4f5"} />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Font</label>
            <select
              name="font"
              defaultValue={t?.font ?? "inter"}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="inter">Inter</option>
              <option value="poppins">Poppins</option>
              <option value="playfair">Playfair</option>
            </select>
          </div>
        </section>

        <Button type="submit" className="w-full">
          Kaydet
        </Button>
      </form>
    </div>
  );
}

function Field({
  label,
  name,
  defaultValue,
  required,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  type?: string;
}) {
  return (
    <div className="flex-1 space-y-1.5">
      <label className="text-sm font-medium" htmlFor={name}>
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue ?? ""}
        className={
          type === "color"
            ? "h-10 w-full rounded-md border border-border"
            : "w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
        }
      />
    </div>
  );
}

function TextArea({
  label,
  name,
  defaultValue,
  required,
  rows = 3,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  rows?: number;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium" htmlFor={name}>
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        required={required}
        rows={rows}
        defaultValue={defaultValue ?? ""}
        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
      />
    </div>
  );
}
