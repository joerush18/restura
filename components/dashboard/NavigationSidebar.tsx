"use client";

import {
  FolderCog,
  Group,
  ImageIcon,
  LayoutDashboard,
  LibrarySquare,
  LineChart,
  Newspaper,
  SettingsIcon,
  ShoppingCart,
  Stamp,
  Star,
  User,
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
import "@restura/components/styles/customize.css";
import { Business } from "@prisma/client";
import { Sidebar, SidebarContent, SidebarHeader } from "../ui/sidebar";

interface NavigationItem {
  label: string;
  href?: string;
  icon?: React.ReactNode;
  children?: NavigationItem[];
}

const navItems: NavigationItem[] = [
  {
    label: "Dashboard",
    href: "",
    icon: <LayoutDashboard />,
  },
  {
    label: "Orders",
    href: "orders",
    icon: <ShoppingCart />,
  },
  {
    label: "Bookings",
    href: "bookings",
    icon: <LibrarySquare />,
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
        icon: <ImageIcon />,
      },
      {
        label: "Blogs",
        href: "blogs",
        icon: <Newspaper />,
      },
    ],
  },

  {
    label: "Settings",
    href: "",
    icon: <SettingsIcon />,
    children: [
      {
        label: "Profile",
        icon: <User />,
        href: "profile",
      },
      {
        label: "User and teams",
        icon: <Group />,
        href: "roles",
      },
    ],
  },
];

const NavigationSidebar = ({ business }: { business: Business }) => {
  const businessId = business.id;
  return (
    <Sidebar>
      <SidebarHeader>
        <div className="px-4 py-3">
          <p className="text-xl font-bold ">{business.name}</p>
          <p className="text-xs text-muted-foreground ">
            Yours day to day place
          </p>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <div className="py-4 px-2 text-sm font-sm [&_svg]:h-4 [&_svg]:w-4">
          <Accordion
            type="single"
            className="w-full mb-4"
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
      </SidebarContent>
    </Sidebar>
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
    <AccordionItem value={`navItem_${index}_${item.label}`} className="pb-0">
      <AccordionTrigger className="px-3 py-2 mb-2 rounded-sm hover:bg-primary/15 border-l-4 border-transparent hover:border-primary flex items-center ">
        <span>{item.icon}</span>
        <p>{item.label}</p>
      </AccordionTrigger>
      {item.children ? (
        <AccordionContent className="px-2 rounded-sm pb-0">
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
        "px-3 py-2 mb-2 text-sm font-medium hover:text-primary hover:cursor-pointer flex items-center gap-6 md:gap-2 rounded-sm hover:bg-primary/15 border-l-4 border-transparent hover:border-primary",
        pathName.split("/")[2] === item.href
          ? "text-primary bg-primary/15 border-primary"
          : pathName.split("/")[2] === undefined && item.href === ""
          ? "text-primary bg-primary/15 border-primary"
          : "text-muted-foreground"
      )}
    >
      <span>{item.icon}</span>
      <p>{item.label}</p>
    </Link>
  );
};
