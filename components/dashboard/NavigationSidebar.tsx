"use client";

import {
  BadgePercent,
  Crown,
  Activity,
  ChefHat,
  BarChart3,
  Bell,
  CalendarDays,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  MessageSquare,
  Receipt,
  Settings,
  Star,
  Tags,
  Users2,
  UtensilsCrossed,
  Users,
  MessagesSquare,
} from "lucide-react";
import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Business } from "@prisma/client";

import { cn } from "@restura/lib/utils";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  useSidebar,
} from "@restura/components/ui/sidebar";
import { useLiveFeed } from "@restura/components/dashboard/live/LiveFeedProvider";
import { Tooltip, TooltipContent, TooltipTrigger } from "@restura/components/ui/tooltip";
import { usePlan } from "@restura/components/dashboard/plan/PlanProvider";
import type { FeatureId } from "@restura/lib/plans/features";
import { useAccess } from "@restura/components/dashboard/team/AccessProvider";
import { canOpen } from "@restura/lib/team/permissions";

interface NavigationItem {
  label: string;
  href: string;
  icon: React.ElementType;
  /** Extra path segments that should also mark this item active */
  matches?: string[];
  count?: number;
  notification?: boolean;
  /** Not built yet: shown greyed out with "Soon". */
  soon?: boolean;
  /** Pro feature: still clickable; shows a Pro chip on Free. */
  pro?: FeatureId;
  /** Also active on deeper paths (settings/hours …), unless another item matches exactly. */
  prefix?: boolean;
}

interface NavigationGroup {
  label: string;
  items: NavigationItem[];
}

const NavigationSidebar = ({ business }: { business: Business }) => {
  const businessId = business.id;
  // Pending-orders badge comes from the shared live feed (refreshes with it).
  const pendingOrders = useLiveFeed().pendingOrders ?? 0;
  const access = useAccess();

  const groups: NavigationGroup[] = [
    {
      label: "Overview",
      items: [
        { label: "Dashboard", href: "", icon: LayoutDashboard },
        {
          label: "Analytics",
          href: "analytics",
          icon: BarChart3,
          pro: "analytics",
        },
        { label: "Customers", href: "customers", icon: Users, pro: "customers" },
        { label: "Reviews", href: "reviews", icon: Star },
        { label: "Guest chats", href: "chats", icon: MessagesSquare, pro: "aiChat" },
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
        { label: "Bookings", href: "bookings", icon: CalendarDays },
        { label: "Floor plan", href: "table-status", icon: Activity, pro: "floor" },
        { label: "Kitchen", href: "kitchen", icon: ChefHat },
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
          soon: true,
        },
      ],
    },
    {
      label: "Growth",
      items: [
        { label: "Deals", href: "deals", icon: BadgePercent, pro: "deals" },
        { label: "Club", href: "club", icon: Crown, pro: "club" },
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
        { label: "Gallery", href: "gallery", icon: ImageIcon, soon: true },
        { label: "Blogs", href: "blogs", icon: FileText, soon: true },
      ],
    },
    {
      label: "Settings",
      items: [
        { label: "Settings", href: "settings", icon: Settings, matches: ["profile"], prefix: true },
        {
          label: "Users & teams",
          href: "settings/team",
          icon: Users2,
        },
      ],
    },
  ];

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border bg-sidebar">
      <SidebarHeader className="gap-4 px-4 pb-2 pt-5 group-data-[collapsible=icon]:px-3">
        {/* Brand */}
        <Link
          href={`/${businessId}`}
          aria-label="Restura home"
          className="flex items-center gap-2.5 rounded-lg px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft">
            <UtensilsCrossed className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-sidebar-foreground group-data-[collapsible=icon]:hidden">
            Restura
          </span>
        </Link>

        {/* Current restaurant */}
        <div className="flex items-center gap-3 rounded-xl border border-sidebar-border bg-background/60 p-2.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0">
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
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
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
          {groups
            .map((g) => ({ ...g, items: g.items.filter((i) => i.soon || canOpen(access.permissions, access.owner, i.href)) }))
            .filter((g) => g.items.some((i) => !i.soon))
            .map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 group-data-[collapsible=icon]:sr-only">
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

      <SidebarFooter className="p-4 group-data-[collapsible=icon]:p-3">
        <a
          href={`/restaurant/${businessId}`}
          target="_blank"
          rel="noreferrer"
          aria-label="Your public page (opens in a new tab)"
          className="group flex items-center gap-3 rounded-xl bg-primary p-3.5 text-primary-foreground shadow-soft group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-2.5 transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2"
        >
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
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
      {/* Click (or drag) the edge to fold the sidebar in to icons and back. */}
      <SidebarRail />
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
  const rest = pathName.split("/").slice(2).join("/");
  const isActive =
    rest === item.href ||
    !!item.matches?.includes(currentPath) ||
    (!!item.prefix && rest.startsWith(`${item.href}/`) && rest !== "settings/team"); // Team has its own item
  const Icon = item.icon;
  const { state, isMobile } = useSidebar();
  const plan = usePlan();
  const locked = !!item.pro && !plan.can(item.pro);
  // Folded to icons: the name moves into a tooltip beside the icon.
  const withTooltip = (el: React.ReactElement) =>
    state === "collapsed" && !isMobile ? (
      <Tooltip>
        <TooltipTrigger asChild>{el}</TooltipTrigger>
        <TooltipContent side="right">
          {item.label}
          {!!item.count && item.count > 0 && ` · ${item.count}`}
          {item.soon ? " · Soon" : locked ? " · Pro" : ""}
        </TooltipContent>
      </Tooltip>
    ) : (
      el
    );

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
      <span className="flex-1 truncate group-data-[collapsible=icon]:sr-only">{item.label}</span>
      {(item.soon || locked) && (
        <span
          className={cn(
            "rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide group-data-[collapsible=icon]:hidden",
            item.soon ? "bg-muted text-muted-foreground" : "bg-highlight/10 text-highlight",
          )}
        >
          {item.soon ? "Soon" : "Pro"}
        </span>
      )}
      {!!item.count && item.count > 0 && (
        <span className="min-w-[22px] rounded-full bg-highlight px-1.5 py-0.5 text-center text-[11px] font-bold text-highlight-foreground group-data-[collapsible=icon]:absolute group-data-[collapsible=icon]:-right-1 group-data-[collapsible=icon]:-top-1 group-data-[collapsible=icon]:min-w-[18px] group-data-[collapsible=icon]:px-1 group-data-[collapsible=icon]:py-0 group-data-[collapsible=icon]:text-[10px]">
          {item.count > 99 ? "99+" : item.count}
        </span>
      )}
      {item.notification && (
        <span className="h-2 w-2 rounded-full bg-destructive group-data-[collapsible=icon]:absolute group-data-[collapsible=icon]:right-1 group-data-[collapsible=icon]:top-1" aria-hidden />
      )}
    </>
  );

  const base =
    "group relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors group-data-[collapsible=icon]:w-10 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0";

  if (item.soon) {
    return withTooltip(
      <span
        aria-disabled="true"
        title="Coming soon"
        className={cn(base, "cursor-not-allowed text-muted-foreground/70")}
      >
        {content}
      </span>
    );
  }

  return withTooltip(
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
