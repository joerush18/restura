import React from "react";
import prismadb from "@restura/lib/prismadb";
import RestaurantInfoForm from "@restura/components/dashboard/profile/RestaurantInfoForm";
import AvailabilityForm from "@restura/components/dashboard/profile/AvailabilityForm";
import Heading from "@restura/components/custom/Heading";
import { IBusiness } from "@restura/types/type";
import { Card } from "@restura/components/ui/card";

interface ProfilePageProps {
  params: {
    restaurantId: string;
  };
}
const ProfilePage = async ({ params }: ProfilePageProps) => {
  const business = await prismadb.business.findFirst({
    where: {
      id: params.restaurantId,
    },
    include: {
      availabilities: true,
      SocialAccount: true,
    },
  });
  return (
    <div className="p-4 md:p-0">
      <div className="md:flex items-start justify-between md:gap-4 w-full">
        <RestaurantInfoForm business={business as IBusiness} />
        <AvailabilityForm business={business as IBusiness} />
      </div>
      <Card className="mt-4 p-4">
        <Heading title="Bank Details" subtitle="Update your bank details" />
      </Card>
    </div>
  );
};

export default ProfilePage;
