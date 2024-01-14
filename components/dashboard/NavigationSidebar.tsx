"use client";

import {
  AmpersandIcon,
  FolderCog,
  HomeIcon,
  LayoutDashboard,
  LibrarySquare,
  LineChart,
  SettingsIcon,
  ShoppingCart,
  Stamp,
  Star,
  UtensilsCrossed,
} from "lucide-react";
import React from "react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@restura/components/ui/accordion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@restura/lib/utils";

interface NavigationItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  children?: NavigationItem[];
}

const navItems: NavigationItem[] = [
  {
    label: "Dashboard",
    href: "",
    icon: <LayoutDashboard />,
    children: [
      {
        label: "Home",
        href: "",
        icon: <HomeIcon />,
      },
      {
        label: "Bookings",
        href: "bookings",
        icon: <LibrarySquare />,
      },
      {
        label: "Orders",
        href: "orders",
        icon: <ShoppingCart />,
      },
      {
        label: "Reviews",
        href: "reviews",
        icon: <Star />,
      },
      {
        label: "Analytics",
        href: "analytics",
        icon: <LineChart />,
      },
    ],
  },
  {
    label: "Content",
    href: "contents",
    icon: <FolderCog />,
    children: [
      {
        label: "Categories",
        href: "categories",
        icon: <Stamp />,
      },
      {
        label: "Menues",
        href: "menues",
        icon: <UtensilsCrossed />,
      },
      {
        label: "Gallery",
        href: "gallery",
        icon: <UtensilsCrossed />,
      },
      {
        label: "Blogs",
        href: "blogs",
        icon: <UtensilsCrossed />,
      },
    ],
  },
  {
    label: "Settings",
    href: "settings",
    icon: <SettingsIcon />,
    children: [
      {
        label: "Profile",
        icon: <AmpersandIcon />,
        href: "profile",
      },
      {
        label: "User and teams",
        icon: <AmpersandIcon />,
        href: "roles",
      },
    ],
  },
];

const NavigationSidebar = ({ businessId }: { businessId: string }) => {
  return (
    <div className="py-4 px-2">
      <Accordion
        type="single"
        className="w-full"
        collapsible
        defaultValue="navItem_0_Dashboard"
      >
        {navItems.map((item, index) => {
          if (item.children) {
            return (
              <NavItem
                item={item}
                index={index}
                businessId={businessId}
                key={`navItems_${index}_${item.label}`}
              />
            );
          }
          return (
            <NoChildrenNavItem
              businessId={businessId}
              item={item}
              key={`navItems_${index}_${item.label}`}
            />
          );
        })}
      </Accordion>
    </div>
  );
};

export default NavigationSidebar;

const NavItem = ({
  item,
  index,
  businessId,
}: {
  item: NavigationItem;
  index: number;
  businessId: string;
}) => {
  return (
    <AccordionItem value={`navItem_${index}_${item.label}`} className="mb-1">
      <AccordionTrigger className="px-3 py-2 rounded-sm hover:bg-primary/15  border-l-4 border-transparent hover:border-primary">
        <div>{item.icon}</div>
        <p>{item.label}</p>
      </AccordionTrigger>
      {item.children ? (
        <AccordionContent className="ml-12 pb-0">
          {item?.children.map((item, index) => {
            if (item.children) {
              return (
                <NavItem
                  businessId={businessId}
                  index={index}
                  item={item}
                  key={`${index}_${item.label}_${index}`}
                />
              );
            }
            return (
              <NoChildrenNavItem
                businessId={businessId}
                item={item}
                key={`navItems_${index}_${item.label}`}
              />
            );
          })}
        </AccordionContent>
      ) : null}
    </AccordionItem>
  );
};

const NoChildrenNavItem = ({
  item,
  businessId,
}: {
  item: NavigationItem;
  businessId: string;
}) => {
  const pathName = usePathname();
  return (
    <Link
      href={`/${businessId}/${item.href}`}
      className={cn(
        "mt-2 rounded-sm text-sm font-medium hover:text-primary hover:cursor-pointer",
        pathName.split("/")[2] === item.href
          ? "text-primary"
          : pathName.split("/")[2] === undefined && item.href === ""
          ? "text-primary"
          : "text-muted-foreground"
      )}
    >
      <p className="my-2">{item.label}</p>
    </Link>
  );
};
