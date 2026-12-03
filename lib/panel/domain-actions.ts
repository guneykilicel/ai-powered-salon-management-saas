"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  addDomainToProject,
  removeDomainFromProject,
  verifyDomain,
  type DomainStatus,
} from "@/lib/vercel/domains";
import { addAuthRedirectUrl, removeAuthRedirectUrl } from "@/lib/supabase/management";
import type { Json } from "@/lib/supabase/database.types";

const DOMAIN_REGEX = /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;

// Site gerçekten canlıya çıktı mı — sahiplik trivial durumlarda anında "verified"
// dönebilir ama asıl belirleyici DNS'in Vercel'e yönlendirilmiş olması (misconfigured=false).
function isLive(status: DomainStatus) {
  return status.ownershipVerified && !status.misconfigured;
}

export async function addCustomDomain(
  salonId: string,
  slug: string,
  formData: FormData,
) {
  const domain = String(formData.get("domain") ?? "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");

  if (!DOMAIN_REGEX.test(domain)) {
    throw new Error("Geçerli bir domain girin (örn. xkuafor.com).");
  }

  const status = await addDomainToProject(domain);
  const live = isLive(status);

  const supabase = await createClient();
  const { error } = await supabase.from("salon_domains").insert({
    salon_id: salonId,
    domain,
    domain_type: "custom",
    is_primary: false,
    verification_status: live ? "verified" : "pending",
    vercel_verification: {
      ownershipChallenges: status.ownershipChallenges,
      dnsRecords: status.dnsRecords,
    } as unknown as Json,
    ssl_status: live ? "issued" : "pending",
    last_checked_at: new Date().toISOString(),
  });

  if (error) throw new Error(error.message);

  if (live) {
    await addAuthRedirectUrl(domain).catch(() => {
      // Redirect URL eklenemezse domain yine de çalışır, sadece o domainde
      // Google OAuth manuel eklenene kadar bozuk kalır — akışı durdurmuyoruz.
    });
  }

  revalidatePath(`/${slug}/panel/domain`);
}

export async function checkDomainVerification(
  domainId: string,
  domain: string,
  slug: string,
) {
  const status = await verifyDomain(domain);
  const live = isLive(status);

  const supabase = await createClient();
  const { error } = await supabase
    .from("salon_domains")
    .update({
      verification_status: live ? "verified" : "pending",
      vercel_verification: {
        ownershipChallenges: status.ownershipChallenges,
        dnsRecords: status.dnsRecords,
      } as unknown as Json,
      ssl_status: live ? "issued" : "pending",
      last_checked_at: new Date().toISOString(),
    })
    .eq("id", domainId);

  if (error) throw new Error(error.message);

  if (live) {
    await addAuthRedirectUrl(domain).catch(() => {});
  }

  revalidatePath(`/${slug}/panel/domain`);
}

export async function removeCustomDomain(
  domainId: string,
  domain: string,
  slug: string,
) {
  await removeDomainFromProject(domain).catch(() => {
    // Vercel'de zaten yoksa (örn. daha önce elle kaldırıldıysa) sessizce geç.
  });
  await removeAuthRedirectUrl(domain).catch(() => {});

  const supabase = await createClient();
  const { error } = await supabase.from("salon_domains").delete().eq("id", domainId);
  if (error) throw new Error(error.message);

  revalidatePath(`/${slug}/panel/domain`);
}
