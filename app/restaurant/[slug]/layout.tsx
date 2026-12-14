import React from "react";
import { notFound } from "next/navigation";
import { CartProvider } from "@restura/components/restaurant/CartProvider";
import StorefrontHeader from "@restura/components/restaurant/storefront/StorefrontHeader";
import StorefrontFooter from "@restura/components/restaurant/storefront/StorefrontFooter";
import BodyAttribute from "@restura/components/theme/BodyAttribute";
import { paletteOf } from "@restura/lib/themes";
import { getStorefrontBusiness, publicBusiness, storefrontBase } from "./data";

/** Shared shell for the restaurant's home, order, reserve and review pages. */
export default async function StorefrontLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { slug: string };
}) {
  const record = await getStorefrontBusiness(params.slug);
  if (!record) notFound();
  const business = publicBusiness(record);
  const base = storefrontBase(params.slug);
  const palette = paletteOf(record.storefrontTheme);

  return (
    <CartProvider persistKey={`restura-cart:${business.id}`}>
      <BodyAttribute name="data-palette" value={palette} />
      {/* The theme's own paper colour must cover the page, so this wrapper paints the background */}
      <div data-palette={palette} className="min-h-screen bg-background text-foreground">
        <StorefrontHeader business={business} base={base} />
        {children}
        <StorefrontFooter business={business} base={base} />
      </div>
    </CartProvider>
  );
}
