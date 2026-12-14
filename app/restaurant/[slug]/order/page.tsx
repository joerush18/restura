import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageIntro from "@restura/components/restaurant/storefront/PageIntro";
import OrderMenu from "@restura/components/restaurant/storefront/OrderMenu";
import { getStorefrontBusiness, storefrontBase, storefrontMenu } from "../data";

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await getStorefrontBusiness(params.slug);
  return { title: b ? `Order online · ${b.name}` : "Restaurant not found" };
}

export default async function OrderPage({ params }: Props) {
  const record = await getStorefrontBusiness(params.slug);
  if (!record) notFound();
  const { categories } = storefrontMenu(record);
  const name = record.name || "Restaurant";

  return (
    <main>
      <PageIntro
        base={storefrontBase(params.slug)}
        restaurant={name}
        eyebrow="Order online"
        title="Hungry?"
        accent="Let's fix that."
        description="Add what you fancy, then choose dine-in, pickup or delivery at checkout."
      />
      <OrderMenu business={{ id: record.id, name: record.name }} categories={categories} />
    </main>
  );
}
