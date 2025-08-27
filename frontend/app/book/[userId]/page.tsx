"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { format, parseISO } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  CalendarDays,
  Clock,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Check,
  Loader2,
} from "lucide-react";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

interface CalendarOwner {
  id: string;
  name: string;
  email: string;
  image: string | null;
  designation: string;
}

interface TimeSlot {
  start: string;
  end: string;
}

interface BookingSettings {
  meetingName: string;
  meetingDescription: string | null;
  availableDurations: number[];
  defaultDuration: number;
}

// Booking form state
interface BookingForm {
  name: string;
  email: string;
  duration: number;
  notes: string;
}

export default function BookingPage() {
  const { userId } = useParams();

  const [date, setDate] = useState<Date>(new Date());
  const [isLoadingOwner, setIsLoadingOwner] = useState(true);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [owner, setOwner] = useState<CalendarOwner | null>(null);
  const [settings, setSettings] = useState<BookingSettings | null>(null);
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [confirmationDialogOpen, setConfirmationDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingForm, setBookingForm] = useState<BookingForm>({
    name: "",
    email: "",
    duration: 30,
    notes: "",
  });

  // Fetch initial data for the booking page
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setIsLoadingOwner(true);
        setIsLoadingSlots(true);

        const formattedDate = format(date, "yyyy-MM-dd");

        const response = await fetch(
          `/api/book/${userId}?date=${formattedDate}`
        );

        if (!response.ok) {
          if (response.status === 404) {
            toast.error("Booking link not found or not active");
          } else {
            toast.error("Failed to load booking information");
          }
          return;
        }

        const data = await response.json();

        // The API returns user and settings separately
        setOwner(data.user);
        setSettings({
          meetingName: data.settings.meetingName,
          meetingDescription: data.settings.meetingDescription,
          availableDurations: data.settings.availableDurations,
          defaultDuration: data.settings.defaultDuration,
        });
        setAvailableSlots(data.slots);

        // Set default duration from settings
        if (data.settings?.defaultDuration) {
          setBookingForm((prev) => ({
            ...prev,
            duration: data.settings.defaultDuration,
          }));
        }
      } catch (error) {
        console.error("Error fetching initial data:", error);
        toast.error("Something went wrong");
      } finally {
        setIsLoadingOwner(false);
        setIsLoadingSlots(false);
      }
    };

    fetchInitialData();
  }, [userId, date]);

  // Fetch available slots when date changes
  const fetchAvailableSlots = async (selectedDate: Date) => {
    try {
      setIsLoadingSlots(true);
      const formattedDate = format(selectedDate, "yyyy-MM-dd");
      const response = await fetch(`/api/book/${userId}?date=${formattedDate}`);

      if (!response.ok) {
        toast.error("Failed to load available slots");
        return;
      }

      const data = await response.json();
      setAvailableSlots(data.slots);
    } catch (error) {
      console.error("Error fetching available slots:", error);
      toast.error("Failed to load time slots");
    } finally {
      setIsLoadingSlots(false);
    }
  };

  const handleDateChange = (newDate: Date | undefined) => {
    if (newDate) {
      setDate(newDate);
      fetchAvailableSlots(newDate);
    }
  };

  const handlePrevDay = () => {
    const prevDay = new Date(date);
    prevDay.setDate(prevDay.getDate() - 1);
    setDate(prevDay);
    fetchAvailableSlots(prevDay);
  };

  const handleNextDay = () => {
    const nextDay = new Date(date);
    nextDay.setDate(nextDay.getDate() + 1);
    setDate(nextDay);
    fetchAvailableSlots(nextDay);
  };

  const handleSlotClick = (slot: TimeSlot) => {
    setSelectedSlot(slot);
    setBookingDialogOpen(true);
  };

  const handleBookingFormChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setBookingForm({
      ...bookingForm,
      [e.target.name]: e.target.value,
    });
  };

  const handleDurationChange = (value: string) => {
    setBookingForm({
      ...bookingForm,
      duration: parseInt(value, 10),
    });
  };

  const handleBookingSubmit = async () => {
    if (!selectedSlot) {
      return;
    }

    // Basic form validation
    if (!bookingForm.name.trim()) {
      toast.error("Please enter your name");
      return;
    }

    if (!bookingForm.email.trim() || !bookingForm.email.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }

    try {
      setIsSubmitting(true);

      // Extract time from the slot's start time
      const startDateTime = parseISO(selectedSlot.start);
      const timeString = format(startDateTime, "HH:mm");
      const dateString = format(startDateTime, "yyyy-MM-dd");

      const response = await fetch(`/api/book/${userId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: bookingForm.name,
          email: bookingForm.email,
          date: dateString,
          time: timeString,
          duration: bookingForm.duration,
          notes: bookingForm.notes,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        if (response.status === 409) {
          toast.error("This time slot is no longer available");
          // Refresh available slots
          fetchAvailableSlots(date);
        } else {
          toast.error(errorData.message || "Failed to book appointment");
        }
        return;
      }

      // Success - show confirmation
      setBookingDialogOpen(false);
      setConfirmationDialogOpen(true);
    } catch (error) {
      console.error("Error creating booking:", error);
      toast.error("Failed to create booking");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingOwner) {
    return (
      <div className="container mx-auto max-w-5xl py-12 px-4">
        <div className="flex flex-col space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!owner || !settings) {
    return (
      <div className="container mx-auto max-w-5xl py-12 px-4 text-center">
        <h2 className="text-xl font-semibold mb-4">Booking not available</h2>
        <p className="text-muted-foreground">
          This booking link is invalid or has been deactivated.
        </p>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-5xl py-8 px-4">
      <Card className="mb-8">
        <CardHeader className="flex flex-row items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarImage src={owner.image || undefined} alt={owner.name} />
            <AvatarFallback>{owner.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div>
            <CardTitle className="text-xl">{owner.name}</CardTitle>
            <p className="text-sm text-muted-foreground">{owner.designation}</p>
          </div>
        </CardHeader>
        <CardContent>
          <h2 className="text-xl font-semibold mb-2">{settings.meetingName}</h2>
          <p className="text-muted-foreground">{settings.meetingDescription}</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CalendarDays className="h-5 w-5" />
              Select a Date
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-4">
              <Button variant="ghost" size="icon" onClick={handlePrevDay}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="font-medium">{format(date, "MMMM d, yyyy")}</div>
              <Button variant="ghost" size="icon" onClick={handleNextDay}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex justify-center mb-6">
              <CalendarComponent
                mode="single"
                selected={date}
                onSelect={handleDateChange}
                className="rounded-md border"
                disabled={{ before: new Date() }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Available Time Slots
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingSlots ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[...Array(6)].map((_, index) => (
                  <Skeleton key={index} className="h-12 w-full" />
                ))}
              </div>
            ) : availableSlots.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No available slots for this day. Please try another date.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {availableSlots.map((slot, index) => {
                  const startDate = parseISO(slot.start);
                  const startTime = format(startDate, "h:mm a");

                  return (
                    <Button
                      key={index}
                      variant="outline"
                      className="justify-start px-3 py-6"
                      onClick={() => handleSlotClick(slot)}
                    >
                      <Clock className="h-4 w-4 mr-2" />
                      {startTime}
                    </Button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Book a Meeting</DialogTitle>
          </DialogHeader>

          {selectedSlot && (
            <div className="py-4">
              <div className="flex items-center gap-2 mb-4 text-sm">
                <Calendar className="h-4 w-4" />
                <span>
                  {format(parseISO(selectedSlot.start), "EEEE, MMMM d, yyyy")}
                </span>
                <Clock className="h-4 w-4 ml-2" />
                <span>
                  {format(parseISO(selectedSlot.start), "h:mm a")} -
                  {format(parseISO(selectedSlot.end), "h:mm a")}
                </span>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Your Name</Label>
                    <Input
                      id="name"
                      name="name"
                      value={bookingForm.name}
                      onChange={handleBookingFormChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Your Email</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={bookingForm.email}
                      onChange={handleBookingFormChange}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="duration">Meeting Duration</Label>
                  <Select
                    value={bookingForm.duration.toString()}
                    onValueChange={handleDurationChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select duration" />
                    </SelectTrigger>
                    <SelectContent>
                      {settings.availableDurations.map((duration) => (
                        <SelectItem key={duration} value={duration.toString()}>
                          {duration} minutes
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Additional Notes</Label>
                  <Textarea
                    id="notes"
                    name="notes"
                    value={bookingForm.notes}
                    onChange={handleBookingFormChange}
                    placeholder="Let me know what the meeting is about..."
                    rows={3}
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              onClick={handleBookingSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Scheduling...
                </>
              ) : (
                "Schedule Meeting"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={confirmationDialogOpen}
        onOpenChange={setConfirmationDialogOpen}
      >
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Meeting Scheduled!</DialogTitle>
          </DialogHeader>

          <div className="py-6 flex flex-col items-center justify-center text-center">
            <div className="bg-primary/10 p-3 rounded-full mb-4">
              <Check className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-lg font-medium mb-2">
              Your meeting is confirmed
            </h3>
            {selectedSlot && (
              <p className="text-muted-foreground mb-4">
                {format(parseISO(selectedSlot.start), "EEEE, MMMM d, yyyy")}{" "}
                <br />
                {format(parseISO(selectedSlot.start), "h:mm a")} -
                {format(parseISO(selectedSlot.end), "h:mm a")}
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              A calendar invitation has been sent to your email.
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              onClick={() => {
                setConfirmationDialogOpen(false);
                fetchAvailableSlots(date); // Refresh available slots
              }}
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
