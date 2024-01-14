"use client";

import { Modal } from "@restura/components/ui/modal";
import React from "react";
import AddCategoryForm from "./AddCategoryForm";

const AddCategoryModal = ({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) => {
  if (isOpen) {
    return (
      <Modal
        title="Add Category"
        description="Add a new category"
        isOpen={isOpen}
        onClose={onClose}
      >
        <AddCategoryForm onClose={onClose} />
      </Modal>
    );
  }
  return null;
};

export default AddCategoryModal;
