"use client";

import { CalendarDays, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { useCalendarSettings } from "@/repository/tanstack/calendar.query";
import { Skeleton } from "@/components/ui/skeleton";

export function CalendarShareButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { data: calendarSettings, isLoading } = useCalendarSettings();

  const copyLink = () => {
    if (calendarSettings?.bookingUrl) {
      navigator.clipboard.writeText(calendarSettings.bookingUrl);
      toast.success("Booking link copied to clipboard");
    } else {
      toast.error("Booking link not available");
    }
  };

  const openSettings = () => {
    setOpen(false);
    router.push("/dashboard/calendar?tab=settings");
  };

  const isShareEnabled = calendarSettings?.shareEnabled || false;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1">
          <Share2 className="h-4 w-4" />
          Share
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share Your Calendar</DialogTitle>
          <DialogDescription>
            Allow others to book meetings with you by sharing your booking link.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-4 py-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : !isShareEnabled ? (
          <div className="py-6 text-center">
            <p className="text-sm text-muted-foreground mb-4">
              Calendar sharing is not enabled. Enable it in your calendar
              settings.
            </p>
            <Button variant="outline" size="sm" onClick={openSettings}>
              Enable Calendar Sharing
            </Button>
          </div>
        ) : (
          <>
            <div className="flex items-center space-x-2 pt-4">
              <div className="grid flex-1 gap-2">
                <Label htmlFor="booking-link" className="sr-only">
                  Booking Link
                </Label>
                <Input
                  id="booking-link"
                  readOnly
                  value={calendarSettings?.bookingUrl || ""}
                  className="w-full"
                />
              </div>
              <Button type="submit" size="sm" onClick={copyLink}>
                Copy
              </Button>
            </div>

            <div className="pt-6">
              <Badge variant="outline" className="gap-1 text-xs">
                <CalendarDays className="h-3 w-3" />
                Availability is set to your calendar settings
              </Badge>
              <p className="mt-2 text-sm text-muted-foreground">
                Configure your availability, buffer time, and meeting durations
                in your calendar settings.
              </p>
              <div className="mt-4">
                <Button variant="outline" size="sm" onClick={openSettings}>
                  Calendar Settings
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
