"use client";

import React, { useState } from "react";
import { IBusiness } from "@restura/types/type";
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
        className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg font-medium transition-all duration-200 backdrop-blur-sm border border-white/30"
      >
        <Settings className="h-4 w-4 mr-2 inline" />
        Update Info
      </button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Building2 className="h-5 w-5 text-blue-600" />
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
