import { redirect } from "next/navigation";

// Çark artık girişsiz/herkese açık — anasayfada (#cark) yaşıyor. Bu sayfa,
// eski linkleri kıracak kadar önemli olmayan bir yönlendirmeden ibaret.
export default async function CarkPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  await params;
  redirect("/#cark");
}
