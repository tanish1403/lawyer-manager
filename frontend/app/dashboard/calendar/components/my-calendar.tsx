"use client";

import { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { DayPilot, DayPilotCalendar } from "@daypilot/daypilot-lite-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Calendar,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Plus,
} from "lucide-react";
import "../calendar-styles.css";
import { ScrollArea } from "@/components/ui/scroll-area";
import React from "react";
import { Switch } from "@/components/ui/switch";
import {
  useCalendarEvents,
  useCreateEventMutation,
  useUpdateEventMutation,
  useDeleteEventMutation,
} from "@/repository/tanstack/calendar.query";
import { CalendarShareButton } from "./calendar-share-button";

interface CalendarEvent {
  id: string;
  text: string;
  start: DayPilot.Date;
  end: DayPilot.Date;
  resource?: string;
  description?: string;
  color?: string;
  backColor?: string;
  barColor?: string;
  eventType?: string;
  visibleToTeam?: boolean;
  createdBy?: string;
  blocking?: boolean;
}

interface EventFormData {
  id: string;
  text: string;
  start: string;
  end: string;
  description: string;
  color: string;
  eventType: string;
  visibleToTeam: boolean;
  blocking: boolean;
}

// Extract the event form to a separate component to prevent calendar rerenders
const EventFormDialog = ({
  isOpen,
  setIsOpen,
  initialValues,
  isEditing,
  onSave,
  onDelete,
  colorOptions,
}: {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  initialValues: EventFormData;
  isEditing: boolean;
  onSave: (values: EventFormData) => void;
  onDelete: () => void;
  colorOptions: { value: string; label: string }[];
}) => {
  // Local state that won't cause parent rerenders
  const [formValues, setFormValues] = useState<EventFormData>(initialValues);

  // Update local form state when initialValues change
  useEffect(() => {
    setFormValues(initialValues);
  }, [initialValues]);

  const handleTextChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormValues((prev) => ({ ...prev, text: e.target.value }));
    },
    []
  );

  const handleStartChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const dateValue = e.target.value
        ? `${e.target.value}:00`
        : new DayPilot.Date().toString();
      setFormValues((prev) => ({ ...prev, start: dateValue }));
    },
    []
  );

  const handleEndChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const dateValue = e.target.value
        ? `${e.target.value}:00`
        : new DayPilot.Date().addHours(1).toString();
      setFormValues((prev) => ({ ...prev, end: dateValue }));
    },
    []
  );

  const handleDescriptionChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setFormValues((prev) => ({ ...prev, description: e.target.value }));
    },
    []
  );

  const handleColorChange = useCallback((value: string) => {
    setFormValues((prev) => ({ ...prev, color: value }));
  }, []);

  const handleEventTypeChange = useCallback((value: string) => {
    setFormValues((prev) => ({ ...prev, eventType: value }));
  }, []);

  const handleVisibleToTeamChange = useCallback((checked: boolean) => {
    setFormValues((prev) => ({ ...prev, visibleToTeam: checked }));
  }, []);

  const handleBlockingChange = useCallback((checked: boolean) => {
    setFormValues((prev) => ({ ...prev, blocking: checked }));
  }, []);

  const handleSave = useCallback(() => {
    if (!formValues.text) return; // Don't save events without a title
    onSave(formValues);
  }, [formValues, onSave]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Event" : "Create New Event"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="eventType">Event Type</Label>
            <Select
              value={formValues.eventType}
              onValueChange={handleEventTypeChange}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select event type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="meeting">Meeting</SelectItem>
                <SelectItem value="reminder">Reminder</SelectItem>
                <SelectItem value="task">Task</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="eventTitle">Event Title</Label>
            <Input
              id="eventTitle"
              value={formValues.text}
              onChange={handleTextChange}
              placeholder="Add title"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startTime">Start Time</Label>
              <Input
                id="startTime"
                type="datetime-local"
                value={new DayPilot.Date(formValues.start).toString(
                  "yyyy-MM-ddTHH:mm"
                )}
                onChange={handleStartChange}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endTime">End Time</Label>
              <Input
                id="endTime"
                type="datetime-local"
                value={new DayPilot.Date(formValues.end).toString(
                  "yyyy-MM-ddTHH:mm"
                )}
                onChange={handleEndChange}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="eventColor">Color</Label>
            <Select value={formValues.color} onValueChange={handleColorChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {colorOptions.map((color) => (
                  <SelectItem key={color.value} value={color.value}>
                    <div className="flex items-center">
                      <div
                        className="w-4 h-4 rounded-full mr-2"
                        style={{ backgroundColor: color.value }}
                      ></div>
                      {color.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center space-x-2 py-2">
            <Switch
              id="visibleToTeam"
              checked={formValues.visibleToTeam}
              onCheckedChange={handleVisibleToTeamChange}
            />
            <Label htmlFor="visibleToTeam">Visible to team</Label>
          </div>

          <div className="flex items-center space-x-2 py-2">
            <Switch
              id="blocking"
              checked={formValues.blocking}
              onCheckedChange={handleBlockingChange}
            />
            <Label htmlFor="blocking">
              Blocking (prevents bookings during this time)
            </Label>
          </div>

          <div className="space-y-2">
            <Label htmlFor="eventDescription">Description</Label>
            <Textarea
              id="eventDescription"
              value={formValues.description}
              onChange={handleDescriptionChange}
              placeholder="Add description"
              rows={3}
            />
          </div>

          <div className="flex justify-between pt-4">
            {isEditing && (
              <Button variant="destructive" onClick={onDelete}>
                Delete
              </Button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button variant="outline" onClick={() => setIsOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave}>Save</Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Use React.memo to prevent unnecessary rerenders
const MemoizedEventFormDialog = React.memo(EventFormDialog);

export function MyCalendar() {
  const calendarRef = useRef<DayPilotCalendar | null>(null);
  const [viewType, setViewType] = useState<"Day" | "Week" | "WorkWeek">("Week");
  const [date, setDate] = useState<DayPilot.Date>(new DayPilot.Date());
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);

  // Replace direct fetching with TanStack Query
  const { data: events = [], isLoading } = useCalendarEvents("my");

  // Setup mutations
  const createEventMutation = useCreateEventMutation();
  const updateEventMutation = useUpdateEventMutation();
  const deleteEventMutation = useDeleteEventMutation();

  // Initialize with current date/time to prevent empty string errors
  const now = new DayPilot.Date();
  const [selectedEvent, setSelectedEvent] = useState<EventFormData>({
    id: "",
    text: "",
    start: now.toString(),
    end: now.addHours(1).toString(),
    description: "",
    color: "#3174ad",
    eventType: "meeting",
    visibleToTeam: false,
    blocking: false,
  });

  const [isEditing, setIsEditing] = useState(false);

  const colorOptions = [
    { value: "#3174ad", label: "Blue" },
    { value: "#6aa84f", label: "Green" },
    { value: "#e69138", label: "Orange" },
    { value: "#cc0000", label: "Red" },
    { value: "#674ea7", label: "Purple" },
  ];

  // No need for fetchEvents or useEffect anymore as TanStack handles that

  const handleDateChange = useCallback(
    (direction: "prev" | "next" | "today") => {
      if (!calendarRef.current?.control) return;

      const calendar = calendarRef.current.control;

      if (direction === "prev") {
        if (viewType === "Day")
          calendar.startDate = calendar.visibleStart().addDays(-1);
        else if (viewType === "Week" || viewType === "WorkWeek")
          calendar.startDate = calendar.visibleStart().addDays(-7);
      } else if (direction === "next") {
        if (viewType === "Day")
          calendar.startDate = calendar.visibleStart().addDays(1);
        else if (viewType === "Week" || viewType === "WorkWeek")
          calendar.startDate = calendar.visibleStart().addDays(7);
      } else {
        calendar.startDate = new DayPilot.Date();
      }

      if (calendar.startDate) {
        setDate(calendar.startDate as DayPilot.Date);
      }
    },
    [viewType]
  );

  const createNewEvent = (args: {
    start: DayPilot.Date;
    end: DayPilot.Date;
    resource?: string | number;
  }) => {
    // Create a default end time of 1 hour later if not specified
    const end = args.end || args.start.addHours(1);

    const newEvent = {
      id: "temp_" + DayPilot.guid(), // Use a temp ID until saved to DB
      text: "",
      start: args.start.toString(),
      end: end.toString(),
      description: "",
      color: "#3174ad",
      eventType: "meeting",
      visibleToTeam: false,
      blocking: false,
    };

    setSelectedEvent(newEvent);
    setIsEditing(false);
    setIsEventModalOpen(true);
  };

  const editEvent = (e: CalendarEvent) => {
    const eventData = {
      id: e.id,
      text: e.text,
      start: e.start.toString(),
      end: e.end.toString(),
      description: e.description || "",
      color: e.backColor || "#3174ad",
      eventType: e.eventType || "meeting",
      visibleToTeam: e.visibleToTeam || false,
      blocking: e.blocking || false,
    };

    setSelectedEvent(eventData);
    setIsEditing(true);
    setIsEventModalOpen(true);
  };

  // Update the save handler to use timestamps
  const handleSaveEvent = useCallback(
    async (formValues: EventFormData) => {
      try {
        const startDate = new DayPilot.Date(formValues.start);
        const endDate = new DayPilot.Date(formValues.end);

        // Convert DayPilot.Date strings to Unix timestamps
        const startTimestamp = new Date(startDate.toString()).getTime();
        const endTimestamp = new Date(endDate.toString()).getTime();

        console.log(startTimestamp, endTimestamp);

        const eventData = {
          title: formValues.text,
          description: formValues.description,
          start: startTimestamp,
          end: endTimestamp,
          color: formValues.color,
          eventType: formValues.eventType,
          visibleToTeam: formValues.visibleToTeam,
          blocking: formValues.blocking,
        };

        if (isEditing) {
          await updateEventMutation.mutateAsync({
            id: formValues.id,
            data: eventData,
          });
        } else {
          await createEventMutation.mutateAsync(eventData);
        }

        setIsEventModalOpen(false);
      } catch (error) {
        console.error("Error saving event:", error);
      }
    },
    [isEditing, createEventMutation, updateEventMutation]
  );

  // Update delete handler to use mutation
  const deleteEvent = useCallback(async () => {
    try {
      await deleteEventMutation.mutateAsync(selectedEvent.id);
      setIsEventModalOpen(false);
    } catch (error) {
      console.error("Error deleting event:", error);
      // Handle error (show notification, etc.)
    }
  }, [selectedEvent.id, deleteEventMutation]);

  // Update move handler to use timestamps
  const handleEventMove = useCallback(
    async (args: DayPilot.CalendarEventMoveArgs) => {
      try {
        const eventId = args.e.id() as string;
        const eventData = {
          start: new Date(args.newStart.toString()).getTime(),
          end: new Date(args.newEnd.toString()).getTime(),
        };

        await updateEventMutation.mutateAsync({
          id: eventId,
          data: eventData,
        });
      } catch (error) {
        console.error("Error updating event:", error);
      }
    },
    [updateEventMutation]
  );

  // Update resize handler to use timestamps
  const handleEventResize = useCallback(
    async (args: DayPilot.CalendarEventResizeArgs) => {
      try {
        const eventId = args.e.id() as string;
        const eventData = {
          start: new Date(args.newStart.toString()).getTime(),
          end: new Date(args.newEnd.toString()).getTime(),
        };

        await updateEventMutation.mutateAsync({
          id: eventId,
          data: eventData,
        });
      } catch (error) {
        console.error("Error updating event:", error);
      }
    },
    [updateEventMutation]
  );

  const formatDisplayDate = () => {
    if (!calendarRef.current?.control) return "";

    const calendar = calendarRef.current.control;
    const start = calendar.visibleStart();
    const end = calendar.visibleEnd().addDays(-1); // Excluding the last day which is not fully visible

    if (viewType === "Day") {
      return start.toString("MMMM d, yyyy");
    } else {
      return `${start.toString("MMM d")} - ${end.toString("MMM d, yyyy")}`;
    }
  };

  // Memoize the calendar configuration
  const calendarConfig = useMemo(
    () => ({
      viewType: viewType,
      durationBarVisible: false,
      timeRangeSelectedHandling: "Enabled" as const,
      eventOverlapHandling: "Default",
      onTimeRangeSelected: (args: DayPilot.CalendarTimeRangeSelectedArgs) =>
        createNewEvent(args),
      eventClickHandling: "Enabled" as const,
      onEventClick: (args: DayPilot.CalendarEventClickArgs) => {
        // We need to convert the event to our format since e.id() is a function in DayPilot
        const event: CalendarEvent = {
          id: args.e.id() as string,
          text: args.e.text() || "",
          start: args.e.start(),
          end: args.e.end(),
          description: args.e.data?.description,
          backColor: args.e.data?.backColor,
          barColor: args.e.data?.barColor,
          eventType: args.e.data?.eventType,
          visibleToTeam: args.e.data?.visibleToTeam,
          blocking: args.e.data?.blocking || false,
        };

        editEvent(event);
      },
      eventMarginRight: 2,
      eventMoveHandling: "Update" as const,
      onEventMove: handleEventMove,
      eventResizeHandling: "Update" as const,
      onEventResize: handleEventResize,
      headerHeight: 30,
      cellHeight: 20,
      locale: "en-us",
      businessBeginsHour: 9,
      businessEndsHour: 17,
      dayBeginsHour: 7,
      dayEndsHour: 21,
      startDate: date,
      heightSpec: "Full" as const,
      height: 600,
      events: events, // Use events from the query
      headerDateFormat: "dddd",
      onBeforeHeaderRender: (args: {
        header: { html: string; areas: any[]; start?: DayPilot.Date };
      }) => {
        const date = args.header.start || new DayPilot.Date();
        const dayName = args.header.html || date.toString("dddd");
        const dateStr = date.toString("MMM d");

        args.header.html = `<div class="day-header">
        <div class="day-name">${dayName}</div>
        <div class="day-date">${dateStr}</div>
      </div>`;
      },
    }),
    [viewType, date, events, handleEventMove, handleEventResize]
  );

  return (
    <>
      {/* Add a loading indicator if needed */}
      {isLoading && <div>Loading calendar events...</div>}

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Calendar</h2>
          <p className="text-muted-foreground">
            Manage your schedule and appointments
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CalendarShareButton />
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-1"
            onClick={() =>
              createNewEvent({
                start: new DayPilot.Date(),
                end: new DayPilot.Date().addHours(1),
              })
            }
          >
            <Plus className="h-4 w-4" />
            Event
          </Button>
        </div>
      </div>

      <Card className="rounded-none">
        <CardHeader className="p-4 bg-background border-b">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDateChange("prev")}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDateChange("today")}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDateChange("next")}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <CardTitle className="text-lg ml-2">
                {formatDisplayDate()}
              </CardTitle>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant={viewType === "Day" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewType("Day")}
              >
                <Calendar className="h-4 w-4 mr-1" />
                Day
              </Button>
              <Button
                variant={viewType === "Week" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewType("Week")}
              >
                <CalendarRange className="h-4 w-4 mr-1" />
                Week
              </Button>
              <Button
                variant={viewType === "WorkWeek" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewType("WorkWeek")}
              >
                <CalendarDays className="h-4 w-4 mr-1" />
                Work Week
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 h-[calc(100vh-210px)] overflow-hidden">
          <ScrollArea className="h-[200px] w-full calendar-content-wrapper">
            <DayPilotCalendar {...calendarConfig} ref={calendarRef} />
          </ScrollArea>
        </CardContent>
      </Card>

      <MemoizedEventFormDialog
        isOpen={isEventModalOpen}
        setIsOpen={setIsEventModalOpen}
        initialValues={selectedEvent}
        isEditing={isEditing}
        onSave={handleSaveEvent}
        onDelete={deleteEvent}
        colorOptions={colorOptions}
      />
    </>
  );
}
