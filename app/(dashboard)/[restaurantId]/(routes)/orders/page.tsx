import OrderTable from "@restura/components/dashboard/order/OrderTable";
import { Card } from "@restura/components/ui/card";
import React from "react";

const OrdersPage = () => {
  return (
    <Card className="p-4 w-full ">
      <OrderTable />
    </Card>
  );
};

export default OrdersPage;
