"use client";

import { useUser } from "@clerk/nextjs";
import { Business } from "@prisma/client";
import Heading from "@restura/components/custom/Heading";
import { getTimeOfDay, getToday } from "@restura/lib/utils/time";
import React from "react";
import { DChart } from "@restura/components/dashboard/home/Charts/DonutChart";
import { LChart } from "@restura/components/dashboard/home/Charts/LineChart";
import { AnalyticsTiles } from "./AnalyticsTiles";
import OrderTable from "../order/OrderTable";
import { Card } from "@restura/components/ui/card";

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
      <div className="h-[300px] w-full flex items-center mt-4 space-x-4 ">
        <div className="w-full h-full">
          <LChart />
        </div>
        <div className="w-full h-full ">
          <DChart />
        </div>
      </div>

      <Card className=" mt-36 p-4">
        <Heading
          title="Orders"
          subtitle="Your latest orders"
          className="mb-4"
        />
        <OrderTable />
      </Card>
    </div>
  );
};

export default Home;
