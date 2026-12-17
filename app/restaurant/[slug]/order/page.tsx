import type { Metadata } from "next";
import { can } from "@restura/lib/plans/features";
import { notFound } from "next/navigation";
import prismadb from "@restura/lib/prismadb";
import PageIntro from "@restura/components/restaurant/storefront/PageIntro";
import OrderMenu from "@restura/components/restaurant/storefront/OrderMenu";
import DealBanner from "@restura/components/restaurant/storefront/DealBanner";
import { storefrontDeals } from "@restura/services/deal.service";
import { clubReady, memberRewards } from "@restura/services/club.service";
import { getMember, getStorefrontBusiness, storefrontBase, storefrontMenu } from "../data";
import { takesOnlineOrders } from "@restura/lib/payments/rules";
import { paymentsEnabled } from "@restura/lib/payments/enabled";
import { abandonCheckout } from "@restura/services/payment.service";

type Props = { params: { slug: string }; searchParams?: { table?: string; unpaid?: string } };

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
  // Table ordering is Pro; on Free, dine-in orders just come in without a table.
  const tables = (
    can(record, "tableOrdering", new Date())
      ? await prismadb.table.findMany({ where: { businessId: record.id, isActive: true }, select: { id: true, name: true } })
      : []
  ).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const presetTable = tables.find((t) => t.id === searchParams?.table)?.id ?? null;
  // Back from Stripe without paying: that order is cancelled quietly; the cart is still in the browser.
  const unpaid = typeof searchParams?.unpaid === "string";
  if (unpaid) await abandonCheckout(record.id, searchParams!.unpaid!);
  const deals = await storefrontDeals(record);
  const clubOn = clubReady(record);
  const member = clubOn ? await getMember(record.id) : null;
  const club = clubOn
    ? { joinUrl: `${storefrontBase(params.slug)}/club`, member: member && { email: member.email, name: member.name }, rewards: member ? await memberRewards(record.id, member.email) : [] }
    : null;

  return (
    <main>
      <PageIntro
        base={storefrontBase(params.slug)}
        restaurant={name}
        eyebrow="Order online"
        title="Hungry?"
        accent="Let's fix that."
        description={
          presetTable
            ? record.dineInPayment === "ON_ORDER"
              ? "Add what you fancy. It goes straight to the kitchen for your table. Please pay at the counter."
              : "Add what you fancy. It goes straight to the kitchen for your table. Order more anytime, and pay before you leave."
            : "Add what you fancy, then choose pickup or delivery at checkout."
        }
      />
      {unpaid && (
        <p role="status" className="mx-auto mb-6 max-w-7xl px-5 text-sm text-muted-foreground sm:px-8">
          Payment cancelled. Nothing was charged, and your order is still here.
        </p>
      )}
      <DealBanner deals={deals.banner} className="mb-8 mt-2" />
      <OrderMenu
        dealsOn={can(record, "deals", new Date())}
        dealBadges={deals.dishBadges}
        club={club}
        // Dine-in only from a table's QR code (Table ordering is Pro, so tables is empty on Free).
        dineIn={!!presetTable}
        business={{
          id: record.id,
          name: record.name,
          stripeReady: paymentsEnabled() && record.stripeReady,
          payments: paymentsEnabled(),
          acceptingOrders: takesOnlineOrders({ ...record, paymentsOn: paymentsEnabled() }) || (!!presetTable && record.acceptingOrders !== false),
        }}
        base={storefrontBase(params.slug)}
        categories={categories}
        tables={tables}
        presetTable={presetTable}
      />
    </main>
  );
}
