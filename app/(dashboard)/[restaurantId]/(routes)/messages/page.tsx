import { Metadata } from "next";
import { requireAccess } from "@restura/lib/auth/access";
import { getBusinessById } from "@restura/services/business.service";
import { auth } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import MessagesClient from "@restura/components/dashboard/messages/MessagesClient";

export const metadata: Metadata = {
  title: "Messages | Restaurant Dashboard",
  description: "Manage customer messages and communications",
};

interface MessagesPageProps {
  params: {
    restaurantId: string;
  };
}

const MessagesPage = async ({ params }: MessagesPageProps) => {
  await requireAccess(params.restaurantId, "orders.view");
  const { userId } = auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const business = await getBusinessById(params.restaurantId);

  if (!business) {
    redirect("/");
  }

  return (
    <div className="flex-1 space-y-4 p-4 pt-6">
      <MessagesClient business={business} />
    </div>
  );
};

export default MessagesPage;
