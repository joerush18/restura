"use client";

import { useUser } from "@clerk/nextjs";
import { Business } from "@prisma/client";
import Heading from "@restura/components/custom/Heading";
import { cn } from "@restura/lib/utils";
import { getTimeOfDay, getToday } from "@restura/lib/utils/time";
import { BookUpIcon, Coins, ShoppingCart, User2 } from "lucide-react";
import React from "react";

const Home = ({ business }: { business: Business }) => {
  const { user } = useUser();
  return (
    <div>
      <Heading
        title={`Good ${getTimeOfDay()} , ${user?.firstName}`}
        subtitle={`Here are your stats for today`}
      >
        {<span className="text-primary font-bold">{getToday()}</span>}
      </Heading>
      {/* Tiles */}
      <AnalyticsTiles />
      {/* TODO: Add analytics */}
    </div>
  );
};

export default Home;

const AnalyticsTiles = () => {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4 mt-4 ">
      <AnalyticsTile
        title="Total Earnings"
        value="Rs. 0"
        icon={<Coins className="h-6 w-6 text-primary" />}
      />
      <AnalyticsTile
        title="Total Orders"
        value="0"
        icon={<ShoppingCart className="h-6 w-6 text-primary" />}
      />
      <AnalyticsTile
        title="Total Bookings"
        value="0"
        icon={<BookUpIcon className="h-6 w-6 text-primary" />}
      />
      <AnalyticsTile
        title="Total Users"
        value="0"
        icon={<User2 className="h-6 w-6 text-primary" />}
      />
    </div>
  );
};

interface AnalyticsTileProps {
  title: string;
  value: string;
  icon: React.ReactNode;
}
const AnalyticsTile = ({ icon, title, value }: AnalyticsTileProps) => {
  return (
    <div
      className={cn(
        `flex items-center space-x-4 p-4 rounded-md shadow-sm border-[1px] `
      )}
    >
      <div
        className={cn(
          `h-12 w-12 rounded-full flex items-center justify-center bg-primary/15 `
        )}
      >
        {icon}
      </div>
      <div>
        <p className="text-md text-muted-foreground ">{title}</p>
        <p className="text-md font-bold">{value}</p>
      </div>
    </div>
  );
};
``;
