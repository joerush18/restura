import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HOMES } from "@restura/components/restaurant/storefront/templates";
import { getStorefrontBusiness, storefrontBase } from "./data";
import { loadHomeData } from "./home-data";
import { lookFor } from "./look";

interface RestaurantPageProps {
  params: { slug: string };
}

export async function generateMetadata({ params }: RestaurantPageProps): Promise<Metadata> {
  const business = await getStorefrontBusiness(params.slug);
  if (!business) return { title: "Restaurant not found" };
  return {
    title: business.name || "Restaurant",
    description:
      business.description || `See the menu, order online and book a table at ${business.name}.`,
  };
}

const RestaurantPage = async ({ params }: RestaurantPageProps) => {
  const record = await getStorefrontBusiness(params.slug);
  if (!record) notFound();
  const [{ template }, data] = await Promise.all([lookFor(record), loadHomeData(record, storefrontBase(params.slug))]);
  const Home = HOMES[template];
  return <Home data={data} />;
};

export default RestaurantPage;
