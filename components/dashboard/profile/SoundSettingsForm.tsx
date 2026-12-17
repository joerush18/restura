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
import Busy from "@restura/components/custom/Busy";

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
    } catch {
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
      <Card className="p-6 bg-primary/5 border-primary/20">
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-2 bg-primary rounded-lg">
            <Bell className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground">
              Notification Sound Settings
            </h3>
            <p className="text-sm text-muted-foreground">
              Customize your notification preferences and sounds
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {/* General Notifications */}
          <div className="space-y-4">
            <h4 className="text-md font-semibold text-foreground border-b border-border pb-2">
              General Settings
            </h4>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-card rounded-lg border border-border">
                <div className="flex items-center space-x-3">
                  <Bell className="h-5 w-5 text-primary" />
                  <div>
                    <Label className="text-sm font-medium text-foreground">
                      Enable Notifications
                    </Label>
                    <p className="text-xs text-muted-foreground">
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

              <div className="flex items-center justify-between p-4 bg-card rounded-lg border border-border">
                <div className="flex items-center space-x-3">
                  {settings.soundEnabled ? (
                    <Volume2 className="h-5 w-5 text-primary" />
                  ) : (
                    <VolumeX className="h-5 w-5 text-muted-foreground" />
                  )}
                  <div>
                    <Label className="text-sm font-medium text-foreground">
                      Sound Notifications
                    </Label>
                    <p className="text-xs text-muted-foreground">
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

              <div className="p-4 bg-card rounded-lg border border-border">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <Volume2 className="h-5 w-5 text-primary" />
                    <Label className="text-sm font-medium text-foreground">
                      Sound Volume
                    </Label>
                  </div>
                  <span className="text-sm font-medium text-muted-foreground">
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
                <p className="text-xs text-muted-foreground mt-2">
                  Adjust the volume of notification sounds
                </p>
              </div>
            </div>
          </div>

          {/* Notification Types */}
          <div className="space-y-4">
            <h4 className="text-md font-semibold text-foreground border-b border-border pb-2">
              Notification Types
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-4 bg-card rounded-lg border border-border">
                <div className="flex items-center space-x-3">
                  <div className="rounded-md p-1 bg-chart-3/10 text-chart-3">
                    <Settings className="h-4 w-4" aria-hidden />
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-foreground">
                      Order Notifications
                    </Label>
                    <p className="text-xs text-muted-foreground">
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

              <div className="flex items-center justify-between p-4 bg-card rounded-lg border border-border">
                <div className="flex items-center space-x-3">
                  <div className="p-1 bg-primary rounded">
                    <Settings className="h-4 w-4 text-primary-foreground" />
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-foreground">
                      Booking Notifications
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Table reservations
                    </p>
                  </div>
                </div>
                <Switch
                  checked={settings.bookingNotifications}
                  onCheckedChange={(checked) =>
                    handleSettingChange("bookingNotifications", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-card rounded-lg border border-border">
                <div className="flex items-center space-x-3">
                  <div className="rounded-md p-1 bg-chart-2/10 text-chart-2">
                    <Settings className="h-4 w-4" aria-hidden />
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-foreground">
                      Payment Notifications
                    </Label>
                    <p className="text-xs text-muted-foreground">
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

              <div className="flex items-center justify-between p-4 bg-card rounded-lg border border-border">
                <div className="flex items-center space-x-3">
                  <div className="rounded-md p-1 bg-chart-4/10 text-chart-4">
                    <Settings className="h-4 w-4" aria-hidden />
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-foreground">
                      System Notifications
                    </Label>
                    <p className="text-xs text-muted-foreground">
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
          <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <TestTube className="h-5 w-5 text-primary" />
                <div>
                  <h4 className="text-sm font-medium text-foreground">
                    Test Notification Sound
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Preview how your notifications will sound
                  </p>
                </div>
              </div>
              <Button
                onClick={handleTestSound}
                variant="outline"
                size="sm"
                className="border-primary/30 text-primary hover:bg-primary/10"
              >
                <Volume2 className="h-4 w-4 mr-2" />
                Test Sound
              </Button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-border">
            <Button
              onClick={handleResetSettings}
              variant="outline"
              size="sm"
              className="border-border text-muted-foreground hover:bg-muted"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset to Defaults
            </Button>

            <Button
              onClick={handleSaveSettings}
              disabled={isLoading}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              <Save className="h-4 w-4 mr-2" />
              {isLoading ? <Busy>Saving…</Busy> : "Save Settings"}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default SoundSettingsForm;
