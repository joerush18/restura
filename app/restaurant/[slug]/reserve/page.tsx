import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageIntro from "@restura/components/restaurant/storefront/PageIntro";
import ReservationDesk from "@restura/components/restaurant/storefront/ReservationDesk";
import { getStorefrontBusiness, publicBusiness, storefrontBase } from "../data";

type Props = { params: { slug: string }; searchParams?: { date?: string; guests?: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await getStorefrontBusiness(params.slug);
  return { title: b ? `Book a table · ${b.name}` : "Restaurant not found" };
}

export default async function ReservePage({ params, searchParams }: Props) {
  const record = await getStorefrontBusiness(params.slug);
  if (!record) notFound();
  const business = publicBusiness(record);

  return (
    <main>
      <PageIntro
        base={storefrontBase(params.slug)}
        restaurant={business.name || "Restaurant"}
        eyebrow="Reservations"
        title="A table,"
        accent="kept warm."
        description="Build your booking and watch your ticket fill in. We'll confirm it by email."
      />
      <ReservationDesk
        business={business}
        initialDate={/^\d{4}-\d{2}-\d{2}$/.test(searchParams?.date ?? "") ? searchParams!.date : undefined}
        initialGuests={Number(searchParams?.guests) || undefined}
      />
    </main>
  );
}
