import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageIntro from "@restura/components/restaurant/storefront/PageIntro";
import OrderTracker from "@restura/components/restaurant/storefront/OrderTracker";
import { getStorefrontBusiness, storefrontBase } from "../data";

type Props = { params: { slug: string }; searchParams?: { code?: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await getStorefrontBusiness(params.slug);
  return { title: b ? `Track your order · ${b.name}` : "Restaurant not found", robots: { index: false } };
}

export default async function TrackPage({ params, searchParams }: Props) {
  const record = await getStorefrontBusiness(params.slug);
  if (!record) notFound();
  const base = storefrontBase(params.slug);

  return (
    <main className="pb-24 sm:pb-32">
      <PageIntro
        base={base}
        restaurant={record.name || "Restaurant"}
        eyebrow="Track your order"
        title="Where's my"
        accent="food?"
        description="Follow your order from the kitchen to you. This page updates by itself."
      />
      <OrderTracker
        business={{ id: record.id, phone: record.phone || null }}
        base={base}
        initialCode={typeof searchParams?.code === "string" ? searchParams.code : null}
      />
    </main>
  );
}
