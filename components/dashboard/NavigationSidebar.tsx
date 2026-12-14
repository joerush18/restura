"use client";

import {
  Palette,
  Activity,
  BarChart3,
  Bell,
  CalendarDays,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  MessageSquare,
  Receipt,
  Star,
  Tags,
  User,
  Users2,
  UtensilsCrossed,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Business, OrderStatus } from "@prisma/client";

import { cn } from "@restura/lib/utils";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@restura/components/ui/sidebar";
import { getOrdersByBusiness } from "@restura/services/order.service";

interface NavigationItem {
  label: string;
  href: string;
  icon: React.ElementType;
  /** Extra path segments that should also mark this item active */
  matches?: string[];
  count?: number;
  notification?: boolean;
  premium?: boolean;
}

interface NavigationGroup {
  label: string;
  items: NavigationItem[];
}

const NavigationSidebar = ({ business }: { business: Business }) => {
  const businessId = business.id;
  const [pendingOrders, setPendingOrders] = useState(0);

  useEffect(() => {
    if (!businessId) return;
    getOrdersByBusiness(businessId)
      .then((orders) =>
        setPendingOrders(
          orders.filter((order) => order.status === OrderStatus.PENDING)
            .length,
        ),
      )
      .catch(() => {
        // Errors are ignored here so a failed count never breaks navigation
      });
  }, [businessId]);

  const groups: NavigationGroup[] = [
    {
      label: "Overview",
      items: [
        { label: "Dashboard", href: "", icon: LayoutDashboard },
        {
          label: "Analytics",
          href: "analytics",
          icon: BarChart3,
          premium: true,
        },
      ],
    },
    {
      label: "Operations",
      items: [
        {
          label: "Orders",
          href: "orders",
          icon: Receipt,
          count: pendingOrders,
        },
        { label: "Table Status", href: "table-status", icon: Activity },
        { label: "Bookings", href: "bookings", icon: CalendarDays },
        { label: "Reviews", href: "reviews", icon: Star },
      ],
    },
    {
      label: "Communication",
      items: [
        {
          label: "Notifications",
          href: "notifications",
          icon: Bell,
          notification: pendingOrders > 0,
        },
        {
          label: "Messages",
          href: "messages",
          icon: MessageSquare,
          premium: true,
        },
      ],
    },
    {
      label: "Content",
      items: [
        { label: "Categories", href: "categories", icon: Tags },
        {
          label: "Menus",
          href: "menues",
          icon: UtensilsCrossed,
          matches: ["create_menu"],
        },
        { label: "Gallery", href: "gallery", icon: ImageIcon, premium: true },
        { label: "Blogs", href: "blogs", icon: FileText, premium: true },
      ],
    },
    {
      label: "Settings",
      items: [
        { label: "Profile", href: "profile", icon: User },
        { label: "Appearance", href: "settings", icon: Palette },
        {
          label: "Users & teams",
          href: "roles",
          icon: Users2,
          premium: true,
        },
      ],
    },
  ];

  return (
    <Sidebar className="border-r border-sidebar-border bg-sidebar">
      <SidebarHeader className="gap-4 px-4 pb-2 pt-5">
        {/* Brand */}
        <Link
          href={`/${businessId}`}
          className="flex items-center gap-2.5 rounded-lg px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft">
            <UtensilsCrossed className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-sidebar-foreground">
            Restura
          </span>
        </Link>

        {/* Current restaurant */}
        <div className="flex items-center gap-3 rounded-xl border border-sidebar-border bg-background/60 p-2.5">
          {business.logo ? (
            <Image
              src={business.logo}
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-lg object-cover"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-sm font-bold text-accent-foreground">
              {(business.name || "R").charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-sidebar-foreground">
              {business.name || "Restaurant"}
            </p>
            <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-success"
                aria-hidden
              />
              Online
            </p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-3 py-2">
        <nav aria-label="Dashboard" className="space-y-5">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                {group.label}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.label}>
                    <NavLink item={item} businessId={businessId} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </SidebarContent>

      <SidebarFooter className="p-4">
        <a
          href={`/restaurant/${businessId}`}
          target="_blank"
          rel="noreferrer"
          className="group flex items-center gap-3 rounded-xl bg-primary p-3.5 text-primary-foreground shadow-soft transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2"
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Your public page</p>
            <p className="truncate text-xs text-primary-foreground/80">
              See what customers see
            </p>
          </div>
          <ExternalLink
            className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </a>
      </SidebarFooter>
    </Sidebar>
  );
};

export default NavigationSidebar;

const NavLink = ({
  item,
  businessId,
}: {
  item: NavigationItem;
  businessId: string;
}) => {
  const pathName = usePathname();
  const currentPath = pathName.split("/")[2] ?? "";
  const isActive =
    currentPath === item.href || !!item.matches?.includes(currentPath);
  const Icon = item.icon;

  const content = (
    <>
      <Icon
        className={cn(
          "h-[18px] w-[18px] shrink-0 transition-colors",
          isActive
            ? "text-sidebar-accent-foreground"
            : "text-muted-foreground group-hover:text-sidebar-foreground",
        )}
        aria-hidden
      />
      <span className="flex-1 truncate">{item.label}</span>
      {item.premium && (
        <span className="rounded-md bg-highlight/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-highlight">
          Pro
        </span>
      )}
      {!!item.count && item.count > 0 && (
        <span className="min-w-[22px] rounded-full bg-highlight px-1.5 py-0.5 text-center text-[11px] font-bold text-highlight-foreground">
          {item.count > 99 ? "99+" : item.count}
        </span>
      )}
      {item.notification && (
        <span className="h-2 w-2 rounded-full bg-destructive" aria-hidden />
      )}
    </>
  );

  const base =
    "group relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors";

  if (item.premium) {
    return (
      <span
        aria-disabled="true"
        title="Available on the Pro plan"
        className={cn(base, "cursor-not-allowed text-muted-foreground/70")}
      >
        {content}
      </span>
    );
  }

  return (
    <Link
      href={`/${businessId}/${item.href}`}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        base,
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
        isActive
          ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground before:absolute before:-left-3 before:top-2 before:h-6 before:w-1 before:rounded-r-full before:bg-sidebar-primary"
          : "text-sidebar-foreground/75 hover:bg-muted hover:text-sidebar-foreground",
      )}
    >
      {content}
    </Link>
  );
};
