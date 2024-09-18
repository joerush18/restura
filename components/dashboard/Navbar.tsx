import React from "react";
import { Bell } from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import MenuToggle from "@restura/components/custom/MenuToggle";
import { ThemeToggle } from "../theme-toggle";
import { Button } from "@restura/components/ui/button";
import SearchBox from "@restura/components/custom/SearchBox";

const Navbar = async () => {
  return (
    <div className="flex h-16 items-center md:pl-[236px] pr-4 bg-white">
      <MenuToggle />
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
