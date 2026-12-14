"use client";

import React, { useState } from "react";
import { IBusiness } from "@restura/types";
import RestaurantInfoForm from "@restura/components/dashboard/profile/RestaurantInfoForm";
import { Building2, Settings } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@restura/components/ui/dialog";

interface UpdateInfoModalProps {
  business: IBusiness;
}

export const UpdateInfoModal = ({ business }: UpdateInfoModalProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex h-9 items-center rounded-lg border border-input bg-card px-3 text-sm font-semibold shadow-soft transition-colors hover:bg-muted"
      >
        <Settings className="h-4 w-4 mr-2 inline" />
        Update Info
      </button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Building2 className="h-5 w-5 text-primary" />
              <span>Update Restaurant Information</span>
            </DialogTitle>
          </DialogHeader>

          <div className="mt-6">
            <RestaurantInfoForm business={business} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
