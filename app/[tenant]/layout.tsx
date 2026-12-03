import { notFound } from "next/navigation";
import { getTenantSiteData } from "@/lib/tenant/get-site-data";

export default async function TenantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const data = await getTenantSiteData(tenant);

  if (!data) {
    notFound();
  }

  return <>{children}</>;
}
