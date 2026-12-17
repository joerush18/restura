import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMostOrderedDishes } from "@restura/services/menu.service";
import { getReviewsByBusiness, getReviewStats } from "@restura/services/review.service";
import { countGuests } from "@restura/services/order.service";
import StorefrontHero from "@restura/components/restaurant/storefront/StorefrontHero";
import Marquee from "@restura/components/restaurant/storefront/Marquee";
import FeaturedDish from "@restura/components/restaurant/storefront/FeaturedDish";
import HouseFavourites from "@restura/components/restaurant/storefront/HouseFavourites";
import EditorialMenu from "@restura/components/restaurant/storefront/EditorialMenu";
import DealBanner from "@restura/components/restaurant/storefront/DealBanner";
import ClubPopup from "@restura/components/restaurant/storefront/club/ClubPopup";
import { clubPerks, clubReady } from "@restura/services/club.service";
import { takesOnlineOrders } from "@restura/lib/payments/rules";
import { paymentsEnabled } from "@restura/lib/payments/enabled";
import { storefrontDeals } from "@restura/services/deal.service";
import GalleryMosaic from "@restura/components/restaurant/storefront/GalleryMosaic";
import StoryAndHours from "@restura/components/restaurant/storefront/StoryAndHours";
import TwoWays from "@restura/components/restaurant/storefront/TwoWays";
import GuestBook from "@restura/components/restaurant/storefront/GuestBook";
import VisitSection from "@restura/components/restaurant/storefront/VisitSection";
import { getMember, getStorefrontBusiness, publicBusiness, storefrontBase, storefrontMenu } from "./data";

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
  const business = publicBusiness(record);
  const base = storefrontBase(params.slug);

  const [mostOrdered, reviews, reviewStats, guests] = await Promise.all([
    getMostOrderedDishes(business.id),
    getReviewsByBusiness(business.id, 8),
    getReviewStats(business.id),
    countGuests(business.id),
  ]);

  const { categories, allDishes } = storefrontMenu(record);
  const deals = await storefrontDeals(record);
  // Guests not in the club get a one-time welcome popup with the deals and an invite.
  const invite = clubReady(record) && !(await getMember(record.id));
  const featured = allDishes.find((d) => d.image && d.isAvailable !== false) ?? allDishes[0];
  const gallery = allDishes
    .filter((d) => d.image)
    .map((d) => ({ src: d.image as string, alt: d.title }));

  const favourites = mostOrdered
    .filter((d): d is NonNullable<typeof d> => d !== null)
    .map((d) => ({
      id: d.id,
      title: d.title,
      description: d.description,
      price: d.price,
      image: d.image || undefined,
      isAvailable: d.isAvailable,
      categories: d.categories?.map((c) => ({ id: c.id, title: c.title })),
      orderCount: d.orderCount || 0,
    }));

  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todayHours =
    business.availabilities.find(
      (a) => a.isActive && a.day.toLowerCase() === today.toLowerCase(),
    ) ?? null;

  const years = Math.max(1, new Date().getFullYear() - new Date(business.createdAt).getFullYear());

  return (
    <main>
      <StorefrontHero
        base={base}
        business={business}
        heroImage={featured?.image || business.logo || undefined}
        heroImageAlt={featured?.image ? featured.title : business.name || undefined}
        todayHours={todayHours}
        rating={{ average: reviewStats?.averageRating || 0, total: reviewStats?.total || 0 }}
        ordering={takesOnlineOrders({ ...record, paymentsOn: paymentsEnabled() })}
        deals={<DealBanner deals={deals.banner} bare loud className="mt-8" />}
        stats={[
          { label: "Dishes", value: String(allDishes.length) },
          { label: guests === 1 ? "Guest served" : "Guests served", value: String(guests) },
          { label: years === 1 ? "Year open" : "Years open", value: String(years) },
        ]}
      />

      <Marquee words={categories.filter((c) => c.menues.length).map((c) => c.title)} />

      {featured && <FeaturedDish dish={featured} base={base} />}

      <HouseFavourites dishes={favourites} base={base} />

      {invite && (
        <ClubPopup businessId={record.id} restaurant={record.name || "our"} clubUrl={`${base}/club`} perks={clubPerks(record).map((p) => p.text)} deals={deals.banner} />
      )}
      <EditorialMenu base={base} categories={categories} dealBadges={deals.dishBadges} />

      <GalleryMosaic images={gallery} />

      <StoryAndHours business={business} hours={business.availabilities} />

      <TwoWays base={base} todayHours={todayHours} />

      <GuestBook
        base={base}
        reviews={reviews}
        stats={{
          total: reviewStats?.total || 0,
          averageRating: reviewStats?.averageRating || 0,
          distribution: reviewStats?.distribution,
        }}
      />

      <VisitSection business={business} />
    </main>
  );
};

export default RestaurantPage;
