import { unstable_noStore as noStore } from "next/cache";
import { getStorefrontData } from "@/lib/storefront";
import { StorefrontApp } from "@/components/StorefrontApp";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function HomePage() {
  noStore();
  const data = await getStorefrontData();
  return <StorefrontApp initialData={data} />;
}
