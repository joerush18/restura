import { Loader } from "lucide-react";
import React from "react";

interface DashboardPageProps {
  params: {
    restaurantId: string;
  };
}
const DashboardPage = ({ params }: DashboardPageProps) => {
  return (
    <div className="flex h-[90vh]  items-center justify-center">
      <div>
        <Loader className="animate-spin h-12 w-12 text-primary" />
      </div>
    </div>
  );
};

export default DashboardPage;
