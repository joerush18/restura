"use client";

import { MenuIcon } from "lucide-react";
import React from "react";
import { Button } from "../ui/button";
import { usePathname } from "next/navigation";

const MenuToggle = () => {
  const pathName = usePathname();
  const title = pathName.split("/")[2];
  return (
    <div className="flex items-center gap-4 ">
      <Button variant="outline" size="icon">
        <MenuIcon className="smallIcon" />
      </Button>
      <p className="text-xl font-bold capitalize ">{title || "Dashboard"}</p>
    </div>
  );
};

export default MenuToggle;
