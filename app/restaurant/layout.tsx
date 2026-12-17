import type { Metadata } from "next";
import "./templates.css";
import { fontDisplay } from "@restura/app/fonts/display";
import StorefrontBodyClass from "@restura/components/restaurant/storefront/StorefrontBodyClass";

export const metadata: Metadata = {
  title: "Restaurant",
  description: "View the menu, order online and book a table.",
};

export default function RestaurantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const themeClass = `storefront ${fontDisplay.variable}`;
  return (
    <div className={`${themeClass} min-h-screen bg-background text-foreground`}>
      <StorefrontBodyClass className={themeClass} />
      {children}
    </div>
  );
}
