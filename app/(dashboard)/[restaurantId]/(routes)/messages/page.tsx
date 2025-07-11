import { Metadata } from "next";
import prismadb from "@restura/lib/prismadb";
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
  const { userId } = auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const business = await prismadb.business.findFirst({
    where: {
      id: params.restaurantId,
      ownerId: userId,
    },
  });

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
