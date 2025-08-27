"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarClock, Copy, Link } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  useCalendarSettings,
  useUpdateCalendarSettingsMutation,
} from "@/repository/tanstack/calendar.query";
import { WeekdayAvailability } from "@/repository/api/resources/calendar-settings.api";
import { Skeleton } from "@/components/ui/skeleton";
// import { useSearchParams } from "next/navigation";

interface CalendarSettingsState {
  weekdayAvailability: {
    monday: WeekdayAvailability;
    tuesday: WeekdayAvailability;
    wednesday: WeekdayAvailability;
    thursday: WeekdayAvailability;
    friday: WeekdayAvailability;
    saturday: WeekdayAvailability;
    sunday: WeekdayAvailability;
  };
  bufferTime: number;
  minimumNotice: number;
  meetingDurations: number[];
  defaultDuration: number;
  shareEnabled: boolean;
  meetingName: string;
  meetingDescription: string;
}

export function CalendarSettings() {
  // const searchParams = useSearchParams();
  // const defaultTab = searchParams.get("tab") || "availability";

  const { data: calendarSettings, isLoading, error } = useCalendarSettings();
  const updateSettingsMutation = useUpdateCalendarSettingsMutation();

  const [settings, setSettings] = useState<CalendarSettingsState>({
    weekdayAvailability: {
      monday: { enabled: true, startTime: "09:00", endTime: "17:00" },
      tuesday: { enabled: true, startTime: "09:00", endTime: "17:00" },
      wednesday: { enabled: true, startTime: "09:00", endTime: "17:00" },
      thursday: { enabled: true, startTime: "09:00", endTime: "17:00" },
      friday: { enabled: true, startTime: "09:00", endTime: "17:00" },
      saturday: { enabled: false, startTime: "09:00", endTime: "17:00" },
      sunday: { enabled: false, startTime: "09:00", endTime: "17:00" },
    },
    bufferTime: 15,
    minimumNotice: 1,
    meetingDurations: [15, 30, 45, 60],
    defaultDuration: 30,
    shareEnabled: false,
    meetingName: "Meeting with me",
    meetingDescription: "Book a time slot for our meeting.",
  });

  // Update the local state when the API data is loaded
  useEffect(() => {
    if (calendarSettings) {
      setSettings({
        weekdayAvailability: calendarSettings.weekdayAvailability as any,
        bufferTime: calendarSettings.bufferTime,
        minimumNotice: calendarSettings.minimumNotice,
        meetingDurations: calendarSettings.meetingDurations as number[],
        defaultDuration: calendarSettings.defaultDuration,
        shareEnabled: calendarSettings.shareEnabled,
        meetingName: calendarSettings.meetingName,
        meetingDescription: calendarSettings.meetingDescription || "",
      });
    }
  }, [calendarSettings]);

  const handleWeekdayToggle = (
    day: keyof CalendarSettingsState["weekdayAvailability"]
  ) => {
    setSettings((prev) => ({
      ...prev,
      weekdayAvailability: {
        ...prev.weekdayAvailability,
        [day]: {
          ...prev.weekdayAvailability[day],
          enabled: !prev.weekdayAvailability[day].enabled,
        },
      },
    }));
  };

  const handleTimeChange = (
    day: keyof CalendarSettingsState["weekdayAvailability"],
    field: "startTime" | "endTime",
    value: string
  ) => {
    setSettings((prev) => ({
      ...prev,
      weekdayAvailability: {
        ...prev.weekdayAvailability,
        [day]: {
          ...prev.weekdayAvailability[day],
          [field]: value,
        },
      },
    }));
  };

  const handleBufferTimeChange = (value: string) => {
    setSettings((prev) => ({
      ...prev,
      bufferTime: parseInt(value) || 0,
    }));
  };

  const handleMinimumNoticeChange = (value: string) => {
    setSettings((prev) => ({
      ...prev,
      minimumNotice: parseInt(value) || 0,
    }));
  };

  const handleSharingToggle = () => {
    setSettings((prev) => ({
      ...prev,
      shareEnabled: !prev.shareEnabled,
    }));
  };

  const handleMeetingNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSettings((prev) => ({
      ...prev,
      meetingName: e.target.value,
    }));
  };

  const handleDescriptionChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    setSettings((prev) => ({
      ...prev,
      meetingDescription: e.target.value,
    }));
  };

  const copyShareLink = () => {
    if (calendarSettings?.bookingUrl) {
      navigator.clipboard.writeText(calendarSettings.bookingUrl);
      toast.success("Link copied to clipboard");
    }
  };

  const saveSettings = async () => {
    try {
      updateSettingsMutation.mutate(settings, {
        onSuccess: () => {
          toast.success("Calendar settings saved");
        },
        onError: (error) => {
          console.error("Error saving settings:", error);
          toast.error("Failed to save settings");
        },
      });
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error("Failed to save settings");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <p className="text-red-500">Error loading calendar settings</p>
        <Button onClick={() => window.location.reload()} className="mt-4">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="availability" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="availability">Availability</TabsTrigger>
          <TabsTrigger value="sharing">Calendar Sharing</TabsTrigger>
        </TabsList>

        <TabsContent value="availability">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-5 w-5" />
                Availability Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Weekly Hours</h3>
                <div className="space-y-3">
                  {Object.entries(settings.weekdayAvailability).map(
                    ([day, availability]) => (
                      <div key={day} className="flex items-center gap-4">
                        <div className="w-28">
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={availability.enabled}
                              onCheckedChange={() =>
                                handleWeekdayToggle(day as any)
                              }
                            />
                            <Label>
                              {day.charAt(0).toUpperCase() + day.slice(1)}
                            </Label>
                          </div>
                        </div>
                        <div className="flex flex-1 items-center gap-2">
                          <Input
                            type="time"
                            value={availability.startTime}
                            onChange={(e) =>
                              handleTimeChange(
                                day as any,
                                "startTime",
                                e.target.value
                              )
                            }
                            disabled={!availability.enabled}
                            className="w-32"
                          />
                          <span>to</span>
                          <Input
                            type="time"
                            value={availability.endTime}
                            onChange={(e) =>
                              handleTimeChange(
                                day as any,
                                "endTime",
                                e.target.value
                              )
                            }
                            disabled={!availability.enabled}
                            className="w-32"
                          />
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="buffer-time">
                    Buffer Time Between Meetings (minutes)
                  </Label>
                  <Select
                    value={settings.bufferTime.toString()}
                    onValueChange={handleBufferTimeChange}
                  >
                    <SelectTrigger id="buffer-time">
                      <SelectValue placeholder="Select buffer time" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">None</SelectItem>
                      <SelectItem value="5">5 minutes</SelectItem>
                      <SelectItem value="10">10 minutes</SelectItem>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="minimum-notice">Minimum Notice (hours)</Label>
                  <Select
                    value={settings.minimumNotice.toString()}
                    onValueChange={handleMinimumNoticeChange}
                  >
                    <SelectTrigger id="minimum-notice">
                      <SelectValue placeholder="Select minimum notice" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">None</SelectItem>
                      <SelectItem value="1">1 hour</SelectItem>
                      <SelectItem value="2">2 hours</SelectItem>
                      <SelectItem value="4">4 hours</SelectItem>
                      <SelectItem value="24">1 day</SelectItem>
                      <SelectItem value="48">2 days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="pt-4">
                <Button
                  onClick={saveSettings}
                  disabled={updateSettingsMutation.isPending}
                >
                  {updateSettingsMutation.isPending
                    ? "Saving..."
                    : "Save Settings"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sharing">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Link className="h-5 w-5" />
                Calendar Sharing
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center space-x-2">
                <Switch
                  id="share-calendar"
                  checked={settings.shareEnabled}
                  onCheckedChange={handleSharingToggle}
                />
                <Label htmlFor="share-calendar">
                  Enable calendar booking link
                </Label>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="meeting-name">Meeting Name</Label>
                  <Input
                    id="meeting-name"
                    value={settings.meetingName}
                    onChange={handleMeetingNameChange}
                    disabled={!settings.shareEnabled}
                    placeholder="Meeting with me"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="meeting-description">Description</Label>
                  <Textarea
                    id="meeting-description"
                    value={settings.meetingDescription}
                    onChange={handleDescriptionChange}
                    disabled={!settings.shareEnabled}
                    placeholder="Book a time slot for our meeting."
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="share-link">Booking Link</Label>
                  <div className="flex">
                    <Input
                      id="share-link"
                      value={calendarSettings?.bookingUrl || ""}
                      readOnly
                      disabled={!settings.shareEnabled}
                      className="flex-1 rounded-r-none"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      className="rounded-l-none"
                      onClick={copyShareLink}
                      disabled={!settings.shareEnabled}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <Button
                  onClick={saveSettings}
                  disabled={
                    !settings.shareEnabled || updateSettingsMutation.isPending
                  }
                >
                  {updateSettingsMutation.isPending
                    ? "Saving..."
                    : "Save Settings"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
