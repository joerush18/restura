import Heading from "@restura/components/custom/Heading";
import OrderTable from "@restura/components/dashboard/order/OrderTable";
import { Card } from "@restura/components/ui/card";
import React from "react";

const OrdersPage = () => {
  return (
    <Card className="p-4 w-full ">
      <Heading title="Orders" subtitle="Your latest orders" className="mb-4" />
      <OrderTable />
    </Card>
  );
};

export default OrdersPage;
