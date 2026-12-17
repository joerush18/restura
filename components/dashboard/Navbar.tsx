"use client";

import React from "react";
import {
  Eye,
} from "lucide-react";
import { UserButton, useUser } from "@clerk/nextjs";
import { useAccess } from "@restura/components/dashboard/team/AccessProvider";
import { ThemeToggle } from "@restura/components/theme-toggle";
import { Button } from "@restura/components/ui/button";
import { SidebarTrigger, useSidebar } from "@restura/components/ui/sidebar";
import { cn } from "@restura/lib/utils";
import { useParams } from "next/navigation";


import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@restura/components/ui/tooltip";




import CommandSearch from "@restura/components/dashboard/search/CommandSearch";
import NotificationBell from "@restura/components/dashboard/notifications/NotificationBell";

const Navbar = () => {
  const state = useSidebar();
  const isExpanded = state.state === "expanded";
  const params = useParams();
  const restaurantId = params.restaurantId as string;
  const { user } = useUser();
  const access = useAccess();

  const handlePreview = () => {
    if (restaurantId) window.open(`/restaurant/${restaurantId}`, "_blank");
  };

  const iconButton =
    "relative h-10 w-10 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground";

  return (
    <TooltipProvider delayDuration={300}>
      <header
        className={cn(
          "fixed right-0 top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-border/70 bg-card/85 px-4 backdrop-blur-md transition-[left] duration-200 ease-linear md:px-6",
          // Folded sidebar is an icon strip (--sidebar-width-icon), not hidden.
          isExpanded ? "md:left-[var(--sidebar-width)]" : "left-0 md:left-[var(--sidebar-width-icon)]",
        )}
      >
        {/* Left: sidebar toggle + search */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <SidebarTrigger
            className="h-10 w-10 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Toggle sidebar"
          />
          <CommandSearch restaurantId={restaurantId} />
        </div>

        {/* Right: actions */}
        <div className="flex items-center gap-1.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={handlePreview}
                className={iconButton}
                aria-label="Preview restaurant website"
              >
                <Eye className="h-[18px] w-[18px]" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Preview restaurant website</TooltipContent>
          </Tooltip>

          {access.has("orders.view") && <NotificationBell restaurantId={restaurantId} className={iconButton} />}

          <ThemeToggle />

          {/* User */}
          <div className="ml-1.5 flex items-center gap-3 border-l border-border pl-3">
            <UserButton
              afterSignOutUrl="/"
              appearance={{ elements: { avatarBox: "h-9 w-9" } }}
            />
            <div className="hidden min-w-0 text-left lg:block">
              <p className="max-w-[160px] truncate text-sm font-semibold text-foreground">
                {user?.fullName || user?.firstName || access.name}
              </p>
              <p className="max-w-[160px] truncate text-xs text-muted-foreground">
                {access.owner ? "Owner" : access.roleName}
              </p>
            </div>
          </div>
        </div>
      </header>

    </TooltipProvider>
  );
};

export default Navbar;
