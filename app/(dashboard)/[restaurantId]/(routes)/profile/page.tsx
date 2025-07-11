import React from "react";
import prismadb from "@restura/lib/prismadb";
import RestaurantInfoForm from "@restura/components/dashboard/profile/RestaurantInfoForm";
import AvailabilityForm from "@restura/components/dashboard/profile/AvailabilityForm";
import SoundSettingsForm from "@restura/components/dashboard/profile/SoundSettingsForm";
import Heading from "@restura/components/custom/Heading";
import { IBusiness } from "@restura/types/type";
import { Card } from "@restura/components/ui/card";
import {
  Building2,
  Clock,
  CreditCard,
  Settings,
  User,
  Sparkles,
  Shield,
  Globe,
  Phone,
  Mail,
  MapPin,
  ChefHat,
  X,
  Bell,
} from "lucide-react";
import { UpdateInfoModal } from "./UpdateInfoModal";

interface ProfilePageProps {
  params: {
    restaurantId: string;
  };
}

const ProfilePage = async ({ params }: ProfilePageProps) => {
  const business = await prismadb.business.findFirst({
    where: {
      id: params.restaurantId,
    },
    include: {
      availabilities: true,
      SocialAccount: true,
    },
  });

  return (
    <div className="space-y-6 p-6">
      {/* Main Content */}
      <div className="space-y-8">
        {/* Current Restaurant Information Display */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Building2 className="h-6 w-6 text-white" />
                <div>
                  <h2 className="text-xl font-semibold text-white">
                    Restaurant Information
                  </h2>
                  <p className="text-blue-100 text-sm">
                    Review your current restaurant details
                  </p>
                </div>
              </div>
              <UpdateInfoModal business={business as IBusiness} />
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                  Basic Information
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-sm font-medium text-gray-600">
                      Restaurant Name
                    </span>
                    <span className="text-sm font-semibold text-gray-900">
                      {business?.name || "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-sm font-medium text-gray-600">
                      Restaurant Type
                    </span>
                    <span className="text-sm font-semibold text-gray-900">
                      {business?.type || "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-sm font-medium text-gray-600">
                      Email
                    </span>
                    <span className="text-sm font-semibold text-gray-900">
                      {business?.email || "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-sm font-medium text-gray-600">
                      Phone
                    </span>
                    <span className="text-sm font-semibold text-gray-900">
                      {business?.phone || "Not set"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Location & Details */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                  Location & Details
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-sm font-medium text-gray-600">
                      Address
                    </span>
                    <span className="text-sm font-semibold text-gray-900">
                      {business?.address || "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-sm font-medium text-gray-600">
                      Country
                    </span>
                    <span className="text-sm font-semibold text-gray-900">
                      {business?.country || "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-sm font-medium text-gray-600">
                      Description
                    </span>
                    <span className="text-sm font-semibold text-gray-900 max-w-xs truncate">
                      {business?.description || "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-sm font-medium text-gray-600">
                      Operating Days
                    </span>
                    <span className="text-sm font-semibold text-gray-900">
                      {business?.availabilities?.length || 0} days
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Operating Hours Section */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Clock className="h-6 w-6 text-white" />
                <div>
                  <h2 className="text-xl font-semibold text-white">
                    Operating Hours
                  </h2>
                  <p className="text-green-100 text-sm">
                    Current availability schedule
                  </p>
                </div>
              </div>
              <button className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg font-medium transition-all duration-200 backdrop-blur-sm border border-white/30">
                <Settings className="h-4 w-4 mr-2 inline" />
                Update Hours
              </button>
            </div>
          </div>

          <div className="p-6">
            <AvailabilityForm business={business as IBusiness} />
          </div>
        </div>
      </div>

      {/* Additional Settings */}
      <div className="space-y-4">
        <div className="flex items-center space-x-2 mb-4">
          <div className="p-2 bg-gradient-to-br from-purple-500 to-violet-600 rounded-lg">
            <CreditCard className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Payment Settings
            </h2>
            <p className="text-sm text-gray-600">
              Manage your payment and billing information
            </p>
          </div>
        </div>

        <Card className="p-6 bg-gradient-to-br from-gray-50 to-gray-100 border-gray-200">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-gray-900">
                Bank Details
              </h3>
              <p className="text-sm text-gray-600">
                Configure your payment processing settings
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-1 text-yellow-600">
                <Sparkles className="h-4 w-4" />
                <span className="text-sm font-medium">Premium Feature</span>
              </div>
              <button className="px-4 py-2 bg-gradient-to-r from-purple-500 to-violet-600 text-white rounded-lg font-medium hover:from-purple-600 hover:to-violet-700 transition-all duration-200 shadow-md">
                Configure
              </button>
            </div>
          </div>
        </Card>
      </div>

      {/* Security & Advanced Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-2 bg-blue-500 rounded-lg">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Security Settings
              </h3>
              <p className="text-sm text-gray-600">
                Manage account security and permissions
              </p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-white rounded-lg">
              <div className="flex items-center space-x-3">
                <User className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">
                  Two-Factor Authentication
                </span>
              </div>
              <div className="w-10 h-6 bg-gray-200 rounded-full relative">
                <div className="w-4 h-4 bg-white rounded-full absolute top-1 left-1 transition-all duration-200"></div>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-white rounded-lg">
              <div className="flex items-center space-x-3">
                <Globe className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">Public Profile</span>
              </div>
              <div className="w-10 h-6 bg-blue-500 rounded-full relative">
                <div className="w-4 h-4 bg-white rounded-full absolute top-1 right-1 transition-all duration-200"></div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-2 bg-green-500 rounded-lg">
              <ChefHat className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Restaurant Features
              </h3>
              <p className="text-sm text-gray-600">
                Enable additional restaurant features
              </p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-white rounded-lg">
              <div className="flex items-center space-x-3">
                <MapPin className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">Location Services</span>
              </div>
              <div className="w-10 h-6 bg-green-500 rounded-full relative">
                <div className="w-4 h-4 bg-white rounded-full absolute top-1 right-1 transition-all duration-200"></div>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-white rounded-lg">
              <div className="flex items-center space-x-3">
                <Clock className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">Auto-Reply Messages</span>
              </div>
              <div className="w-10 h-6 bg-gray-200 rounded-full relative">
                <div className="w-4 h-4 bg-white rounded-full absolute top-1 left-1 transition-all duration-200"></div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Sound Settings */}
      <div className="space-y-4">
        <div className="flex items-center space-x-2 mb-4">
          <div className="p-2 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg">
            <Bell className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Sound & Notification Settings
            </h2>
            <p className="text-sm text-gray-600">
              Customize your notification preferences and sounds
            </p>
          </div>
        </div>

        <SoundSettingsForm />
      </div>
    </div>
  );
};

export default ProfilePage;
