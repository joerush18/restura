import React from "react";
import MenuTable from "./MenuTable";
import { IMenu } from "@restura/types/type";
import { Card } from "@restura/components/ui/card";

const MenuLists = ({ menues }: { menues: IMenu[] }) => {
  return (
    <Card className="mt-4 p-4">
      <MenuTable menues={menues} />
    </Card>
  );
};

export default MenuLists;
