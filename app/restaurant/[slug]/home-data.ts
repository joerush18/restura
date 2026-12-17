import { getMostOrderedDishes } from "@restura/services/menu.service";
import { getReviewsByBusiness, getReviewStats } from "@restura/services/review.service";
import { countGuests } from "@restura/services/order.service";
import { clubPerks, clubReady } from "@restura/services/club.service";
import { storefrontDeals } from "@restura/services/deal.service";
import { takesOnlineOrders } from "@restura/lib/payments/rules";
import { paymentsEnabled } from "@restura/lib/payments/enabled";
import { headlineOf, sectionsOf, visibleSections } from "@restura/lib/storefront/templates";
import { getMember, getStorefrontBusiness, publicBusiness, storefrontMenu } from "./data";

type StorefrontRecord = NonNullable<Awaited<ReturnType<typeof getStorefrontBusiness>>>;

/** Everything a template's home page shows. Every template gets the same data. */
export async function loadHomeData(record: StorefrontRecord, base: string) {
  const business = publicBusiness(record);
  const [mostOrdered, reviews, reviewStats, guests, deals] = await Promise.all([
    getMostOrderedDishes(business.id),
    getReviewsByBusiness(business.id, 8),
    getReviewStats(business.id),
    countGuests(business.id),
    storefrontDeals(record),
  ]);

  const { categories, allDishes } = storefrontMenu(record);
  // Guests not in the club get a one-time welcome popup with the deals and an invite.
  const invite = clubReady(record) && !(await getMember(record.id));
  const featured = allDishes.find((d) => d.image && d.isAvailable !== false) ?? allDishes[0];
  const gallery = allDishes.filter((d) => d.image).map((d) => ({ src: d.image as string, alt: d.title }));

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
    business.availabilities.find((a) => a.isActive && a.day.toLowerCase() === today.toLowerCase()) ?? null;
  const years = Math.max(1, new Date().getFullYear() - new Date(business.createdAt).getFullYear());

  const heroImage = record.storefrontHero || featured?.image || business.logo || undefined;
  const reviewTotal = reviewStats?.total || 0;

  return {
    base,
    business,
    recordId: record.id,
    ordering: takesOnlineOrders({ ...record, paymentsOn: paymentsEnabled() }),
    categories,
    allDishes,
    deals,
    invite,
    clubPerks: clubPerks(record).map((p) => p.text),
    featured,
    gallery,
    favourites,
    todayHours,
    reviews,
    reviewStats: { total: reviewTotal, averageRating: reviewStats?.averageRating || 0, distribution: reviewStats?.distribution },
    guests,
    years,
    headline: headlineOf(record.storefrontHeadline, business.name),
    heroImage,
    heroImageAlt: record.storefrontHero ? business.name || "" : featured?.image ? featured.title : business.name || "",
    sections: visibleSections(sectionsOf(record.storefrontSections), {
      favourites: favourites.length,
      gallery: gallery.length >= 3 ? gallery.length : 0, // the gallery needs three photos to look right
      story: !!business.description || business.availabilities.some((a) => a.isActive),
      reviews: reviewTotal,
    }),
  };
}

export type HomeData = Awaited<ReturnType<typeof loadHomeData>>;
