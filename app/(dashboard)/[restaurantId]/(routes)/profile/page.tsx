import React from "react";
import LogoHeader from "@restura/components/dashboard/profile/LogoHeader";
import prismadb from "@restura/lib/prismadb";
import RestaurantInfoForm from "@restura/components/dashboard/profile/RestaurantInfoForm";
import { Business } from "@prisma/client";
import AvailabilityForm from "@restura/components/dashboard/profile/AvailabilityForm";
import Heading from "@restura/components/custom/Heading";
import { IBusiness } from "@restura/types/type";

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
      {/* <LogoHeader /> */}
      <div className="md:flex items-start justify-between md:gap-8 w-full">
        <RestaurantInfoForm business={business as IBusiness} />
        <AvailabilityForm business={business as IBusiness} />
      </div>
      <div className="mt-8">
        <Heading title="Bank Details" subtitle="Update your bank details" />
      </div>
    </div>
  );
};

export default ProfilePage;
