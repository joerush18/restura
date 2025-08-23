import { notFound } from "next/navigation";
import prismadb from "@restura/lib/prismadb";
import RestaurantHeader from "@restura/components/restaurant/RestaurantHeader";
import RestaurantHero from "@restura/components/restaurant/RestaurantHero";
import RestaurantMenu from "@restura/components/restaurant/RestaurantMenu";
import RestaurantAbout from "@restura/components/restaurant/RestaurantAbout";
import RestaurantContact from "@restura/components/restaurant/RestaurantContact";
import RestaurantFooter from "@restura/components/restaurant/RestaurantFooter";
import { CartProvider } from "@restura/components/restaurant/CartProvider";
import { getMostOrderedDishes } from "@restura/actions/menu/action";
import MostOrderedDishes from "@restura/components/restaurant/MostOrderedDishes";
import ReviewsSection from "@restura/components/restaurant/ReviewsSection";
import {
  getReviewsByBusiness,
  getReviewStats,
} from "@restura/actions/review/action";
import ChefsSpecial from "@restura/components/restaurant/ChefsSpecial";
import GallerySection from "@restura/components/restaurant/GallerySection";
import PublicTableLayout from "@restura/components/restaurant/PublicTableLayout";
import { getOrdersByBusiness } from "@restura/actions/order/action";

interface RestaurantPageProps {
  params: {
    slug: string;
  };
}

const RestaurantPage = async ({ params }: RestaurantPageProps) => {
  // Find business by slug (you might want to add a slug field to your Business model)
  const business = await prismadb.business.findFirst({
    where: {
      id: params.slug, // For now using ID as slug, you can add a slug field later
    },
    include: {
      categories: {
        include: {
          menues: true,
        },
      },
      availabilities: true,
      bankDetail: true,
      SocialAccount: true,
    },
  });

  if (!business) {
    notFound();
  }

  // Fetch most ordered dishes
  const mostOrderedDishes = await getMostOrderedDishes(business.id);
  // Fetch reviews and stats
  const reviews = await getReviewsByBusiness(business.id, 6);
  const reviewStats = await getReviewStats(business.id);
  // Fetch all orders for stats
  const allOrders = await getOrdersByBusiness(business.id);

  // Gather all menu items for Chef's Special and Gallery
  const allMenuItems = business.categories.flatMap((cat) => cat.menues);
  const chefsSpecial = allMenuItems[0]
    ? { ...allMenuItems[0], image: allMenuItems[0].image || undefined }
    : null;
  const galleryImages = allMenuItems
    .map((item) => item.image || undefined)
    .filter((img): img is string => Boolean(img));

  // Real numbers for stats
  const happyCustomers = new Set(
    allOrders.map((o: any) => o.customerEmail || o.customerName)
  ).size;
  const menuItems = allMenuItems.length;
  const yearsExperience = business.createdAt
    ? Math.max(
        1,
        new Date().getFullYear() - new Date(business.createdAt).getFullYear()
      )
    : 1;
  const averageRating = reviewStats?.averageRating || 4.8;
  const totalReviews = reviewStats?.total || 0;

  return (
    <CartProvider>
      <div className="min-h-screen bg-gradient-to-br from-white via-gray-50 to-white relative overflow-hidden">
        {/* Background Decoration */}
        <div className="absolute inset-0 bg-gradient-to-br from-green-50/30via-transparent to-emerald-50/30"></div>
        <div className="absolute top-0left-1/4 w-96 h-96 bg-gradient-to-br from-green-200/20 to-emerald-20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-gradient-to-br from-emerald-200/20 to-emerald-20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-gradient-to-br from-green-100/10 to-emerald-10 rounded-full blur-2xl"></div>

        <div className="relative z-10">
          {/* Header */}
          <RestaurantHeader business={business} />

          {/* Hero Section */}
          <RestaurantHero
            business={business}
            happyCustomers={happyCustomers}
            menuItems={menuItems}
            yearsExperience={yearsExperience}
            averageRating={averageRating}
            totalReviews={totalReviews}
          />

          {/* Chefs Special Section */}
          {chefsSpecial && <ChefsSpecial dish={chefsSpecial} />}

          {/* Most Ordered Dishes Section */}
          <MostOrderedDishes
            dishes={mostOrderedDishes
              .filter((dish): dish is NonNullable<typeof dish> => dish !== null)
              .map((dish) => ({
                id: dish.id,
                title: dish.title,
                description: dish.description,
                price: dish.price,
                image: dish.image || undefined,
                categories: dish.categories?.map(cat => ({ id: cat.id, title: cat.title })),
                orderCount: dish.orderCount || 0,
              }))}
          />

          {/* Gallery Section */}
          <GallerySection images={galleryImages} />

          {/* Discounted Dishes Section (Placeholder) */}
          <section className="py-12 bg-gradient-to-r from-green-50 to-emerald-50 text-center relative">
            <div className="absolute inset-0 bg-white/50"></div>
            <div className="relative z-10">
              <h2 className="text-2xl font-bold mb-2 text-green-800">
                Discounted Dishes
              </h2>
              <p className="text-gray-700">
                Special offers coming soon! Stay tuned for delicious deals.
              </p>
            </div>
          </section>

          {/* Menu Section */}
          <RestaurantMenu
            business={{
              ...business,
              categories: business.categories.map((category) => ({
                id: category.id,
                title: category.title,
                description: category.description || "",
                menues: category.menues.map((menu) => ({
                  id: menu.id,
                  title: menu.title,
                  description: menu.description,
                  price: menu.price,
                  image: menu.image || undefined,
                  preparationTime: menu.preparationTime,
                  isAvailable: menu.isAvailable,
                })),
              })),
            }}
          />

          {/* About Section */}
          <RestaurantAbout
            business={business}
            happyCustomers={happyCustomers}
            menuItems={menuItems}
            yearsExperience={yearsExperience}
            averageRating={averageRating}
            totalReviews={totalReviews}
          />

          {/* Table Layout Section */}
          <section className="py-16 bg-gradient-to-r from-green-50 to-emerald-50">
            <div className="container mx-auto px-4">
              <PublicTableLayout business={business} />
            </div>
          </section>

          {/* Reviews Section */}
          <ReviewsSection
            businessId={business.id}
            reviews={reviews}
            reviewStats={reviewStats}
          />

          {/* Contact Section */}
          <RestaurantContact business={business} />

          {/* Footer */}
          <RestaurantFooter business={business} poweredBy />
        </div>
      </div>
    </CartProvider>
  );
};

export default RestaurantPage;
