import { getTenantSiteData } from "@/lib/tenant/get-site-data";
import { TEMPLATE_COMPONENTS } from "@/lib/templates/registry";

export default async function TenantHome({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const data = await getTenantSiteData(tenant);

  if (!data) return null; // layout.tsx zaten notFound() çağırdı

  const Template = TEMPLATE_COMPONENTS[data.salon.template_id];

  return (
    <Template
      salonId={data.salon.id}
      salonName={data.salon.name}
      logoUrl={data.logoUrl}
      content={data.content}
      theme={data.theme}
      services={data.services}
      wheelPrizes={data.wheelPrizes}
      bookingEnabled={data.bookingEnabled}
    />
  );
}
