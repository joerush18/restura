import { notFound } from "next/navigation";
import prismadb from "@restura/lib/prismadb";
import RestaurantHeader from "@restura/components/restaurant/RestaurantHeader";
import RestaurantHero from "@restura/components/restaurant/RestaurantHero";
import RestaurantMenu from "@restura/components/restaurant/RestaurantMenu";
import RestaurantAbout from "@restura/components/restaurant/RestaurantAbout";
import RestaurantContact from "@restura/components/restaurant/RestaurantContact";
import RestaurantFooter from "@restura/components/restaurant/RestaurantFooter";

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

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <RestaurantHeader business={business} />

      {/* Hero Section */}
      <RestaurantHero business={business} />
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
      <RestaurantAbout business={business} />

      {/* Contact Section */}
      <RestaurantContact business={business} />

      {/* Footer */}
      <RestaurantFooter business={business} />
    </div>
  );
};

export default RestaurantPage;
