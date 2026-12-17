import StorefrontHero from "@restura/components/restaurant/storefront/StorefrontHero";
import Marquee from "@restura/components/restaurant/storefront/Marquee";
import FeaturedDish from "@restura/components/restaurant/storefront/FeaturedDish";
import HouseFavourites from "@restura/components/restaurant/storefront/HouseFavourites";
import EditorialMenu from "@restura/components/restaurant/storefront/EditorialMenu";
import DealBanner from "@restura/components/restaurant/storefront/DealBanner";
import ClubPopup from "@restura/components/restaurant/storefront/club/ClubPopup";
import GalleryMosaic from "@restura/components/restaurant/storefront/GalleryMosaic";
import StoryAndHours from "@restura/components/restaurant/storefront/StoryAndHours";
import TwoWays from "@restura/components/restaurant/storefront/TwoWays";
import GuestBook from "@restura/components/restaurant/storefront/GuestBook";
import VisitSection from "@restura/components/restaurant/storefront/VisitSection";
import type { HomeData } from "../types";

/** Bistro: the original Restura site. Cream paper, editorial serif, dotted-leader menu. */
export default function BistroHome({ data: d }: { data: HomeData }) {
  return (
    <main>
      <StorefrontHero
        base={d.base}
        business={d.business}
        headline={d.headline}
        heroImage={d.heroImage}
        heroImageAlt={d.heroImageAlt}
        todayHours={d.todayHours}
        rating={{ average: d.reviewStats.averageRating, total: d.reviewStats.total }}
        ordering={d.ordering}
        deals={<DealBanner deals={d.deals.banner} bare loud className="mt-8" />}
        stats={[
          { label: "Dishes", value: String(d.allDishes.length) },
          { label: d.guests === 1 ? "Guest served" : "Guests served", value: String(d.guests) },
          { label: d.years === 1 ? "Year open" : "Years open", value: String(d.years) },
        ]}
      />

      <Marquee words={d.categories.filter((c) => c.menues.length).map((c) => c.title)} />

      {d.featured && <FeaturedDish dish={d.featured} base={d.base} />}

      {d.sections.has("favourites") && <HouseFavourites dishes={d.favourites} base={d.base} />}

      {d.invite && (
        <ClubPopup businessId={d.recordId} restaurant={d.business.name || "our"} clubUrl={`${d.base}/club`} perks={d.clubPerks} deals={d.deals.banner} />
      )}
      <EditorialMenu base={d.base} categories={d.categories} dealBadges={d.deals.dishBadges} />

      {d.sections.has("gallery") && <GalleryMosaic images={d.gallery} />}

      {d.sections.has("story") && <StoryAndHours business={d.business} hours={d.business.availabilities} />}

      <TwoWays base={d.base} todayHours={d.todayHours} />

      {d.sections.has("reviews") && (
        <GuestBook base={d.base} reviews={d.reviews} stats={d.reviewStats} />
      )}

      <VisitSection business={d.business} />
    </main>
  );
}
