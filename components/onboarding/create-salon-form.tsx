"use client";

import { useState, useActionState } from "react";
import { createSalonSelfService, type CreateSalonState } from "@/lib/onboarding/actions";
import { slugify, validateSlug } from "@/lib/onboarding/slug";
import { TEMPLATE_CATALOG } from "@/lib/templates/catalog";
import type { TemplateKey } from "@/lib/content/schema";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const initialState: CreateSalonState = {};

export function CreateSalonForm() {
  const [state, formAction, pending] = useActionState(
    createSalonSelfService,
    initialState,
  );
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [templateId, setTemplateId] = useState<TemplateKey | "">("");

  const slugHint = slug ? validateSlug(slug) : null;

  return (
    <form action={formAction} className="space-y-6">
      <div className="space-y-1.5">
        <label className="text-sm font-medium" htmlFor="name">
          Salon Adı
        </label>
        <input
          id="name"
          name="name"
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
          }}
          className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-primary focus:ring-3 focus:ring-primary/15"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium" htmlFor="slug">
          Adresiniz (subdomain)
        </label>
        <input
          id="slug"
          name="slug"
          required
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(e.target.value.toLowerCase());
          }}
          className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-primary focus:ring-3 focus:ring-primary/15"
        />
        <p className="text-xs text-muted-foreground">
          {slug ? `${slug}.` : "adresiniz."}
          {process.env.NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN ?? "localhost:3000"}
        </p>
        {slugHint && <p className="text-xs text-destructive">{slugHint}</p>}
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Şablon</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {TEMPLATE_CATALOG.map((t) => (
            <label
              key={t.key}
              className={cn(
                "cursor-pointer space-y-2 rounded-xl border p-3.5 text-sm transition-colors",
                templateId === t.key
                  ? "border-primary ring-3 ring-primary/15"
                  : "border-border hover:border-primary/40",
              )}
            >
              <input
                type="radio"
                name="template_id"
                value={t.key}
                required
                checked={templateId === t.key}
                onChange={() => setTemplateId(t.key)}
                className="sr-only"
              />
              <div
                className="h-10 w-full rounded-lg"
                style={{ background: t.swatch }}
              />
              <div className="font-medium">{t.label}</div>
              <p className="text-xs text-muted-foreground">{t.description}</p>
            </label>
          ))}
        </div>
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Oluşturuluyor…" : "Salonumu Oluştur"}
      </Button>
    </form>
  );
}
