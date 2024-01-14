"use client";
import Heading from "@restura/components/custom/Heading";
import { Button } from "@restura/components/ui/button";
import React from "react";
import AddCategoryModal from "./AddCategoryModal";

const CategoryPageClient = () => {
  const [isOpen, setIsOpen] = React.useState(false);
  return (
    <div className="flex justify-between items-center">
      <Heading title="Menu Categories" subtitle="Manage your categories" />
      <Button onClick={() => setIsOpen(true)}>Add Category</Button>
      <AddCategoryModal
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
        }}
      />
    </div>
  );
};

export default CategoryPageClient;
