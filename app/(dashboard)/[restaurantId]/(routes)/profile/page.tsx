import React from "react";
import { getBusinessForProfile } from "@restura/services/business.service";
import AvailabilityForm from "@restura/components/dashboard/profile/AvailabilityForm";
import SoundSettingsForm from "@restura/components/dashboard/profile/SoundSettingsForm";
import { IBusiness } from "@restura/types";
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
  MapPin,
  ChefHat,
  Bell,
} from "lucide-react";
import { UpdateInfoModal } from "./UpdateInfoModal";

interface ProfilePageProps {
  params: {
    restaurantId: string;
  };
}

const ProfilePage = async ({ params }: ProfilePageProps) => {
  const business = await getBusinessForProfile(params.restaurantId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your restaurant profile, hours and preferences.
        </p>
      </div>
      {/* Main Content */}
      <div className="space-y-6">
        {/* Current Restaurant Information Display */}
        <div className="surface overflow-hidden">
          <div className="border-b border-border/70 px-6 py-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground"><Building2 className="h-5 w-5" aria-hidden /></span>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    Restaurant Information
                  </h2>
                  <p className="text-sm text-muted-foreground">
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
                <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">
                  Basic Information
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-sm font-medium text-muted-foreground">
                      Restaurant Name
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      {business?.name || "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-sm font-medium text-muted-foreground">
                      Restaurant Type
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      {business?.type || "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-sm font-medium text-muted-foreground">
                      Email
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      {business?.email || "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-sm font-medium text-muted-foreground">
                      Phone
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      {business?.phone || "Not set"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Location & Details */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">
                  Location & Details
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-sm font-medium text-muted-foreground">
                      Address
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      {business?.address || "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-sm font-medium text-muted-foreground">
                      Country
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      {business?.country || "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-sm font-medium text-muted-foreground">
                      Description
                    </span>
                    <span className="text-sm font-semibold text-foreground max-w-xs truncate">
                      {business?.description || "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="text-sm font-medium text-muted-foreground">
                      Operating Days
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      {business?.availabilities?.length || 0} days
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Operating Hours Section */}
        <div className="surface overflow-hidden">
          <div className="border-b border-border/70 px-6 py-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground"><Clock className="h-5 w-5" aria-hidden /></span>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    Operating Hours
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Current availability schedule
                  </p>
                </div>
              </div>
              <button className="inline-flex h-9 items-center rounded-lg border border-input bg-card px-3 text-sm font-semibold shadow-soft transition-colors hover:bg-muted">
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
          <div className="rounded-xl p-2 bg-chart-3/10 text-chart-3">
            <CreditCard className="h-5 w-5" aria-hidden />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Payment Settings
            </h2>
            <p className="text-sm text-muted-foreground">
              Manage your payment and billing information
            </p>
          </div>
        </div>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-foreground">
                Bank Details
              </h3>
              <p className="text-sm text-muted-foreground">
                Configure your payment processing settings
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-1 text-highlight">
                <Sparkles className="h-4 w-4" />
                <span className="text-sm font-medium">Premium Feature</span>
              </div>
              <button className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90">
                Configure
              </button>
            </div>
          </div>
        </Card>
      </div>

      {/* Security & Advanced Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="rounded-xl p-2 bg-accent text-accent-foreground">
              <Shield className="h-5 w-5" aria-hidden />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                Security Settings
              </h3>
              <p className="text-sm text-muted-foreground">
                Manage account security and permissions
              </p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-muted/60 rounded-lg">
              <div className="flex items-center space-x-3">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">
                  Two-Factor Authentication
                </span>
              </div>
              <div className="w-10 h-6 bg-muted rounded-full relative">
                <div className="w-4 h-4 bg-background rounded-full absolute top-1 left-1 transition-all duration-200"></div>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-muted/60 rounded-lg">
              <div className="flex items-center space-x-3">
                <Globe className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Public Profile</span>
              </div>
              <div className="w-10 h-6 bg-primary rounded-full relative">
                <div className="w-4 h-4 bg-background rounded-full absolute top-1 right-1 transition-all duration-200"></div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="rounded-xl p-2 bg-chart-4/10 text-chart-4">
              <ChefHat className="h-5 w-5" aria-hidden />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                Restaurant Features
              </h3>
              <p className="text-sm text-muted-foreground">
                Enable additional restaurant features
              </p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-muted/60 rounded-lg">
              <div className="flex items-center space-x-3">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Location Services</span>
              </div>
              <div className="w-10 h-6 bg-primary rounded-full relative">
                <div className="w-4 h-4 bg-background rounded-full absolute top-1 right-1 transition-all duration-200"></div>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-muted/60 rounded-lg">
              <div className="flex items-center space-x-3">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Auto-Reply Messages</span>
              </div>
              <div className="w-10 h-6 bg-muted rounded-full relative">
                <div className="w-4 h-4 bg-background rounded-full absolute top-1 left-1 transition-all duration-200"></div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Sound Settings */}
      <div className="space-y-4">
        <div className="flex items-center space-x-2 mb-4">
          <div className="rounded-xl p-2 bg-chart-2/10 text-chart-2">
            <Bell className="h-5 w-5" aria-hidden />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Sound & Notification Settings
            </h2>
            <p className="text-sm text-muted-foreground">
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
