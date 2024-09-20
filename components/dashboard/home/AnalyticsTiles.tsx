import { Card } from "@restura/components/ui/card";
import { cn } from "@restura/lib/utils";
import { BookUpIcon, Coins, ShoppingCart, User2 } from "lucide-react";

export const AnalyticsTiles = () => {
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
    <Card className={cn(`flex items-center space-x-4 p-4`)}>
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
    </Card>
  );
};
``;
