import type { Metadata } from "next";
import { notFound } from "next/navigation";
import prismadb from "@restura/lib/prismadb";
import PageIntro from "@restura/components/restaurant/storefront/PageIntro";
import OrderMenu from "@restura/components/restaurant/storefront/OrderMenu";
import { getStorefrontBusiness, storefrontBase, storefrontMenu } from "../data";

type Props = { params: { slug: string }; searchParams?: { table?: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await getStorefrontBusiness(params.slug);
  return { title: b ? `Order online · ${b.name}` : "Restaurant not found" };
}

export default async function OrderPage({ params, searchParams }: Props) {
  const record = await getStorefrontBusiness(params.slug);
  if (!record) notFound();
  const { categories } = storefrontMenu(record);
  const name = record.name || "Restaurant";
  // Dine-in guests pick their table; a QR link (?table=<id>) preselects it.
  const tables = (
    await prismadb.table.findMany({ where: { businessId: record.id, isActive: true }, select: { id: true, name: true } })
  ).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const presetTable = tables.find((t) => t.id === searchParams?.table)?.id ?? null;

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
      <OrderMenu
        business={{ id: record.id, name: record.name, acceptingOrders: record.acceptingOrders !== false }}
        base={storefrontBase(params.slug)}
        categories={categories}
        tables={tables}
        presetTable={presetTable}
      />
    </main>
  );
}
