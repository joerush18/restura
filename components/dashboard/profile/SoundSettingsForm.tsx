"use client";

import React, { useState, useEffect } from "react";
import { Card } from "@restura/components/ui/card";
import { Button } from "@restura/components/ui/button";
import { Switch } from "@restura/components/ui/switch";
import { Label } from "@restura/components/ui/label";
import { Slider } from "@restura/components/ui/slider";
import {
  Volume2,
  VolumeX,
  Bell,
  Settings,
  TestTube,
  Save,
  RotateCcw,
} from "lucide-react";
import {
  showSuccessToast,
  showErrorToast,
  showInfoToast,
} from "@restura/lib/utils/toast-utils";
import { playNotificationSound } from "@restura/lib/utils/notification-sound";

interface SoundSettings {
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  volume: number;
  testSoundEnabled: boolean;
  orderNotifications: boolean;
  bookingNotifications: boolean;
  paymentNotifications: boolean;
  systemNotifications: boolean;
}

const SoundSettingsForm = () => {
  const [settings, setSettings] = useState<SoundSettings>({
    notificationsEnabled: true,
    soundEnabled: true,
    volume: 50,
    testSoundEnabled: true,
    orderNotifications: true,
    bookingNotifications: true,
    paymentNotifications: true,
    systemNotifications: true,
  });
  const [isLoading, setIsLoading] = useState(false);

  // Load settings from localStorage on component mount
  useEffect(() => {
    const savedSettings = localStorage.getItem("soundSettings");
    if (savedSettings) {
      try {
        const parsedSettings = JSON.parse(savedSettings);
        setSettings(parsedSettings);
      } catch (error) {
        console.error("Error loading sound settings:", error);
      }
    }
  }, []);

  // Save settings to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem("soundSettings", JSON.stringify(settings));
  }, [settings]);

  const handleSettingChange = (
    key: keyof SoundSettings,
    value: boolean | number
  ) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleTestSound = () => {
    if (settings.soundEnabled) {
      playNotificationSound();
      showSuccessToast("Test Sound", "Notification sound played successfully");
    } else {
      showErrorToast("Sound Disabled", "Enable sound to test notifications");
    }
  };

  const handleSaveSettings = async () => {
    setIsLoading(true);
    try {
      // Simulate API call to save settings
      await new Promise((resolve) => setTimeout(resolve, 1000));

      showSuccessToast(
        "Settings Saved",
        "Your sound preferences have been updated"
      );
    } catch (error) {
      showErrorToast("Error", "Failed to save settings. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetSettings = () => {
    const defaultSettings: SoundSettings = {
      notificationsEnabled: true,
      soundEnabled: true,
      volume: 50,
      testSoundEnabled: true,
      orderNotifications: true,
      bookingNotifications: true,
      paymentNotifications: true,
      systemNotifications: true,
    };
    setSettings(defaultSettings);
    showInfoToast(
      "Settings Reset",
      "Sound settings have been reset to defaults"
    );
  };

  return (
    <div className="space-y-6">
      {/* Main Sound Settings */}
      <Card className="p-6 bg-gradient-to-br from-orange-50 to-red-50 border-orange-200">
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-2 bg-orange-500 rounded-lg">
            <Bell className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Notification Sound Settings
            </h3>
            <p className="text-sm text-gray-600">
              Customize your notification preferences and sounds
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {/* General Notifications */}
          <div className="space-y-4">
            <h4 className="text-md font-semibold text-gray-800 border-b border-orange-200 pb-2">
              General Settings
            </h4>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-orange-100">
                <div className="flex items-center space-x-3">
                  <Bell className="h-5 w-5 text-orange-500" />
                  <div>
                    <Label className="text-sm font-medium text-gray-900">
                      Enable Notifications
                    </Label>
                    <p className="text-xs text-gray-500">
                      Receive notifications for new orders and updates
                    </p>
                  </div>
                </div>
                <Switch
                  checked={settings.notificationsEnabled}
                  onCheckedChange={(checked) =>
                    handleSettingChange("notificationsEnabled", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-orange-100">
                <div className="flex items-center space-x-3">
                  {settings.soundEnabled ? (
                    <Volume2 className="h-5 w-5 text-green-500" />
                  ) : (
                    <VolumeX className="h-5 w-5 text-gray-500" />
                  )}
                  <div>
                    <Label className="text-sm font-medium text-gray-900">
                      Sound Notifications
                    </Label>
                    <p className="text-xs text-gray-500">
                      Play sound when new notifications arrive
                    </p>
                  </div>
                </div>
                <Switch
                  checked={settings.soundEnabled}
                  onCheckedChange={(checked) =>
                    handleSettingChange("soundEnabled", checked)
                  }
                />
              </div>

              <div className="p-4 bg-white rounded-lg border border-orange-100">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <Volume2 className="h-5 w-5 text-blue-500" />
                    <Label className="text-sm font-medium text-gray-900">
                      Sound Volume
                    </Label>
                  </div>
                  <span className="text-sm font-medium text-gray-600">
                    {settings.volume}%
                  </span>
                </div>
                <Slider
                  value={[settings.volume]}
                  onValueChange={(value) =>
                    handleSettingChange("volume", value[0])
                  }
                  max={100}
                  min={0}
                  step={10}
                  className="w-full"
                />
                <p className="text-xs text-gray-500 mt-2">
                  Adjust the volume of notification sounds
                </p>
              </div>
            </div>
          </div>

          {/* Notification Types */}
          <div className="space-y-4">
            <h4 className="text-md font-semibold text-gray-800 border-b border-orange-200 pb-2">
              Notification Types
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-orange-100">
                <div className="flex items-center space-x-3">
                  <div className="p-1 bg-blue-500 rounded">
                    <Settings className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-900">
                      Order Notifications
                    </Label>
                    <p className="text-xs text-gray-500">
                      New orders and updates
                    </p>
                  </div>
                </div>
                <Switch
                  checked={settings.orderNotifications}
                  onCheckedChange={(checked) =>
                    handleSettingChange("orderNotifications", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-orange-100">
                <div className="flex items-center space-x-3">
                  <div className="p-1 bg-green-500 rounded">
                    <Settings className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-900">
                      Booking Notifications
                    </Label>
                    <p className="text-xs text-gray-500">Table reservations</p>
                  </div>
                </div>
                <Switch
                  checked={settings.bookingNotifications}
                  onCheckedChange={(checked) =>
                    handleSettingChange("bookingNotifications", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-orange-100">
                <div className="flex items-center space-x-3">
                  <div className="p-1 bg-emerald-500 rounded">
                    <Settings className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-900">
                      Payment Notifications
                    </Label>
                    <p className="text-xs text-gray-500">
                      Payment confirmations
                    </p>
                  </div>
                </div>
                <Switch
                  checked={settings.paymentNotifications}
                  onCheckedChange={(checked) =>
                    handleSettingChange("paymentNotifications", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-orange-100">
                <div className="flex items-center space-x-3">
                  <div className="p-1 bg-orange-500 rounded">
                    <Settings className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-900">
                      System Notifications
                    </Label>
                    <p className="text-xs text-gray-500">
                      App updates and alerts
                    </p>
                  </div>
                </div>
                <Switch
                  checked={settings.systemNotifications}
                  onCheckedChange={(checked) =>
                    handleSettingChange("systemNotifications", checked)
                  }
                />
              </div>
            </div>
          </div>

          {/* Test Sound */}
          <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <TestTube className="h-5 w-5 text-blue-500" />
                <div>
                  <h4 className="text-sm font-medium text-gray-900">
                    Test Notification Sound
                  </h4>
                  <p className="text-xs text-gray-600">
                    Preview how your notifications will sound
                  </p>
                </div>
              </div>
              <Button
                onClick={handleTestSound}
                variant="outline"
                size="sm"
                className="border-blue-300 text-blue-600 hover:bg-blue-50"
              >
                <Volume2 className="h-4 w-4 mr-2" />
                Test Sound
              </Button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-orange-200">
            <Button
              onClick={handleResetSettings}
              variant="outline"
              size="sm"
              className="border-gray-300 text-gray-600 hover:bg-gray-50"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset to Defaults
            </Button>

            <Button
              onClick={handleSaveSettings}
              disabled={isLoading}
              className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white"
            >
              <Save className="h-4 w-4 mr-2" />
              {isLoading ? "Saving..." : "Save Settings"}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default SoundSettingsForm;
