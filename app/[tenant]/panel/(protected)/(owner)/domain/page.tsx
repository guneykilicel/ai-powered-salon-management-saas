import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  addCustomDomain,
  checkDomainVerification,
  removeCustomDomain,
} from "@/lib/panel/domain-actions";
import { getPlatformSubdomainHost } from "@/lib/tenant/subdomain";
import { Button } from "@/components/ui/button";

type OwnershipChallenge = {
  type: string;
  domain: string;
  value: string;
  reason: string;
};

type DnsRecord = {
  type: string;
  value: string;
};

type VercelVerification = {
  ownershipChallenges?: OwnershipChallenge[];
  dnsRecords?: DnsRecord[];
};

export default async function DomainPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const supabase = await createClient();

  const { data: salon } = await supabase
    .from("salons")
    .select("id")
    .eq("slug", tenant)
    .maybeSingle();

  if (!salon) notFound();

  const { data: domains } = await supabase
    .from("salon_domains")
    .select("id, domain, domain_type, verification_status, ssl_status, vercel_verification")
    .eq("salon_id", salon.id)
    .order("created_at");

  const customDomains = domains?.filter((d) => d.domain_type === "custom") ?? [];

  const addAction = addCustomDomain.bind(null, salon.id, tenant);

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">Domain</h1>

      <div className="rounded-md border border-border p-4">
        <p className="text-sm text-muted-foreground">Otomatik alt alan adınız</p>
        <p className="font-medium">{getPlatformSubdomainHost(tenant)}</p>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Özel Domainler
        </h2>

        {customDomains.length === 0 && (
          <p className="text-sm text-muted-foreground">Henüz özel bir domain eklenmedi.</p>
        )}

        {customDomains.map((d) => {
          const checkAction = checkDomainVerification.bind(null, d.id, d.domain, tenant);
          const removeAction = removeCustomDomain.bind(null, d.id, d.domain, tenant);
          // "verification_status"/"ssl_status" ikisi de canlı mı sinyalini taşıyor
          // (bkz. lib/panel/domain-actions.ts:isLive) — ikisi de "verified"/"issued"
          // olmadan site o domainde çalışmaz.
          const live = d.verification_status === "verified" && d.ssl_status === "issued";
          const verification = (d.vercel_verification as unknown as VercelVerification | null) ?? {};
          const ownershipChallenges = verification.ownershipChallenges ?? [];
          const dnsRecords = verification.dnsRecords ?? [];

          return (
            <div key={d.id} className="space-y-3 rounded-md border border-border p-4">
              <div className="flex items-center justify-between">
                <p className="font-medium">{d.domain}</p>
                <span
                  className={
                    live
                      ? "rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800"
                      : "rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800"
                  }
                >
                  {live ? "Yayında" : "DNS bekleniyor"}
                </span>
              </div>

              {!live && (
                <div className="space-y-2 rounded-md bg-muted p-3 text-xs">
                  {ownershipChallenges.length > 0 && (
                    <div>
                      <p className="font-medium text-foreground">
                        1. Önce sahiplik doğrulaması için bu kaydı ekleyin:
                      </p>
                      {ownershipChallenges.map((c, i) => (
                        <p key={i} className="font-mono text-muted-foreground">
                          {c.type} {c.domain} → {c.value}
                        </p>
                      ))}
                    </div>
                  )}
                  {dnsRecords.length > 0 && (
                    <div>
                      <p className="font-medium text-foreground">
                        {ownershipChallenges.length > 0 ? "2. " : ""}
                        Domain sağlayıcınızda bu kayıtlardan birini ekleyin:
                      </p>
                      {dnsRecords.map((r, i) => (
                        <p key={i} className="font-mono text-muted-foreground">
                          {r.type} → {r.value}
                        </p>
                      ))}
                    </div>
                  )}
                  <p className="text-muted-foreground">
                    Kayıt eklendikten sonra yayına girmesi birkaç dakika sürebilir —
                    ekledikten sonra &quot;Doğrulamayı Kontrol Et&quot;e basın.
                  </p>
                </div>
              )}

              <div className="flex gap-2">
                {!live && (
                  <form action={checkAction}>
                    <Button type="submit" variant="outline" size="sm">
                      Doğrulamayı Kontrol Et
                    </Button>
                  </form>
                )}
                <form action={removeAction}>
                  <Button type="submit" variant="destructive" size="sm">
                    Kaldır
                  </Button>
                </form>
              </div>
            </div>
          );
        })}
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Yeni Domain Ekle
        </h2>
        <form action={addAction} className="flex gap-2 rounded-md border border-border p-4">
          <input
            name="domain"
            required
            placeholder="xkuafor.com"
            className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
          <Button type="submit">Ekle</Button>
        </form>
      </div>
    </div>
  );
}
