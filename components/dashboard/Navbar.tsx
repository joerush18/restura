"use client";

import React from "react";
import { Bell } from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { ThemeToggle } from "../theme-toggle";
import { Button } from "@restura/components/ui/button";
import SearchBox from "@restura/components/custom/SearchBox";
import { SidebarTrigger, useSidebar } from "../ui/sidebar";
import { cn } from "@restura/lib/utils";

const Navbar = () => {
  const state = useSidebar();
  const isExpanded = state.state === "expanded";
  return (
    <div
      className={cn(
        "flex h-16 items-center px-6 border-b-[1px] fixed top-0 right-0 z-40  bg-sidebar transition-all duration-200 ease-linear",
        isExpanded ? "left-64" : "left-0"
      )}
    >
      <SidebarTrigger />
      <div className="ml-auto flex items-center space-x-4">
        <SearchBox />
        <Button variant="outline" size="icon">
          <Bell className="smallIcon" />
        </Button>
        <ThemeToggle />
        <UserButton afterSignOutUrl="/" />
      </div>
    </div>
  );
};

export default Navbar;
