import React from "react";
import { UserButton } from "@clerk/nextjs";
import { ThemeToggle } from "../theme-toggle";
import { Business } from "@prisma/client";
import MenuToggle from "@restura/components/custom/MenuToggle";

interface INavbarProps {
  business: Business;
}

const Navbar = async ({ business }: INavbarProps) => {
  return (
    <div className="border-b">
      <div className="flex h-16 items-center px-4">
        <MenuToggle />
        <div className="">
          <p className="text-xl font-bold ">{business.name}</p>
          <p className="text-xs text-muted-foreground ">
            Your's day to day place
          </p>
        </div>
        <div className="ml-auto flex items-center space-x-4">
          <ThemeToggle />
          <UserButton afterSignOutUrl="/" />
        </div>
      </div>
    </div>
  );
};

export default Navbar;
