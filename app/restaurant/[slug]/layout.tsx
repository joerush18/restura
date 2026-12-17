import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { CartProvider } from "@restura/components/restaurant/CartProvider";
import StorefrontHeader from "@restura/components/restaurant/storefront/StorefrontHeader";
import StorefrontFooter from "@restura/components/restaurant/storefront/StorefrontFooter";
import BodyAttribute from "@restura/components/theme/BodyAttribute";
import StorefrontBodyClass from "@restura/components/restaurant/storefront/StorefrontBodyClass";
import PreviewBanner from "@restura/components/restaurant/storefront/PreviewBanner";
import { templateFontClass } from "@restura/app/fonts/templates";
import { STOREFRONT_TEMPLATES } from "@restura/lib/storefront/templates";
import { lookFor } from "./look";
import { can } from "@restura/lib/plans/features";
import { clubReady } from "@restura/services/club.service";
import { takesOnlineOrders } from "@restura/lib/payments/rules";
import { paymentsEnabled } from "@restura/lib/payments/enabled";
import { getMember, getStorefrontBusiness, publicBusiness, storefrontBase } from "./data";
import ChatButton from "@restura/components/restaurant/storefront/chat/ChatButton";
import { aiEnabled } from "@restura/lib/ai/provider";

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
  // Free gets a free template in its own colours; a saved Pro choice is kept for when they upgrade.
  const { template, palette, preview } = await lookFor(record);
  const fonts = templateFontClass(template);
  const branded = !can(record, "removeBranding", now);
  const clubOn = clubReady(record);
  const member = clubOn ? await getMember(record.id) : null;
  // The route also checks the monthly allowance; out of allowance, the panel says the assistant is unavailable.
  const chatOn = aiEnabled() && record.aiChatOn && can(record, "aiChat", now);

  return (
    <CartProvider persistKey={`restura-cart:${business.id}`}>
      <BodyAttribute name="data-palette" value={palette} />
      <BodyAttribute name="data-template" value={template} />
      {fonts && <StorefrontBodyClass className={fonts} />}
      {/* The theme's own paper colour must cover the page, so this wrapper paints the background */}
      <div data-palette={palette} data-template={template} className={`min-h-screen bg-background text-foreground ${fonts}`}>
        {preview && (
          <PreviewBanner name={STOREFRONT_TEMPLATES.find((t) => t.id === preview)?.name ?? preview} businessId={record.id} />
        )}
        <StorefrontHeader business={business} base={base} ordering={takesOnlineOrders({ ...record, paymentsOn: paymentsEnabled() })} club={clubOn ? { label: member ? member.name?.split(/\s+/)[0] || "My club" : "Join the club" } : null} />
        {children}
        <StorefrontFooter business={business} base={base} branded={branded} />
        {chatOn && (
          <Suspense fallback={null}>
            <ChatButton businessId={business.id} base={base} name={business.name ?? "us"} />
          </Suspense>
        )}
      </div>
    </CartProvider>
  );
}
