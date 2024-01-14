import React from "react";
import MenuTable from "./MenuTable";
import { IMenu } from "@restura/types/type";

const MenuLists = ({ menues }: { menues: IMenu[] }) => {
  return (
    <div className="mt-8">
      <MenuTable menues={menues} />
    </div>
  );
};

export default MenuLists;
