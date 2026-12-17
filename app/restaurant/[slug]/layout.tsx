import React from "react";
import { notFound } from "next/navigation";
import { CartProvider } from "@restura/components/restaurant/CartProvider";
import StorefrontHeader from "@restura/components/restaurant/storefront/StorefrontHeader";
import StorefrontFooter from "@restura/components/restaurant/storefront/StorefrontFooter";
import BodyAttribute from "@restura/components/theme/BodyAttribute";
import { DEFAULT_PALETTE, paletteOf } from "@restura/lib/themes";
import { can } from "@restura/lib/plans/features";
import { clubReady } from "@restura/services/club.service";
import { takesOnlineOrders } from "@restura/lib/payments/rules";
import { paymentsEnabled } from "@restura/lib/payments/enabled";
import { getMember, getStorefrontBusiness, publicBusiness, storefrontBase } from "./data";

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
  const now = new Date();
  // Free shows the default theme; the saved choice is kept for when they upgrade.
  const palette = can(record, "themes", now) ? paletteOf(record.storefrontTheme) : DEFAULT_PALETTE;
  const branded = !can(record, "removeBranding", now);
  const clubOn = clubReady(record);
  const member = clubOn ? await getMember(record.id) : null;

  return (
    <CartProvider persistKey={`restura-cart:${business.id}`}>
      <BodyAttribute name="data-palette" value={palette} />
      {/* The theme's own paper colour must cover the page, so this wrapper paints the background */}
      <div data-palette={palette} className="min-h-screen bg-background text-foreground">
        <StorefrontHeader business={business} base={base} ordering={takesOnlineOrders({ ...record, paymentsOn: paymentsEnabled() })} club={clubOn ? { label: member ? member.name?.split(/\s+/)[0] || "My club" : "Join the club" } : null} />
        {children}
        <StorefrontFooter business={business} base={base} branded={branded} />
      </div>
    </CartProvider>
  );
}
