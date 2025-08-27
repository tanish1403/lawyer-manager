"use client";

import { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { DayPilot, DayPilotCalendar } from "@daypilot/daypilot-lite-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Calendar,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  User,
} from "lucide-react";
import "../calendar-styles.css";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useCalendarEvents } from "@/repository/tanstack/calendar.query";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { authClient } from "@/lib/auth-client";

// Interface for team member
interface TeamMember {
  id: string;
  name: string;
  isVisible: boolean;
  avatarUrl?: string;
}

export function TeamCalendar() {
  const calendarRef = useRef<DayPilotCalendar | null>(null);
  const [viewType, setViewType] = useState<"Day" | "Week" | "WorkWeek">("Week");
  const [date, setDate] = useState<DayPilot.Date>(new DayPilot.Date());
  const { data: session } = authClient.useSession();

  // State for team member filtering
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [showMyself, setShowMyself] = useState(true);

  // Replace direct fetching with TanStack Query
  const { data: rawEvents = [], isLoading } = useCalendarEvents("team");

  // Extract unique team members from events and initialize visibility
  useEffect(() => {
    if (rawEvents.length > 0) {
      const membersMap = new Map<string, TeamMember>();

      rawEvents.forEach((event) => {
        if (event.userId && !membersMap.has(event.userId)) {
          const creatorName = event.user?.name || "Unknown";

          membersMap.set(event.userId, {
            id: event.userId,
            name: creatorName,
            isVisible: true, // All visible by default
            avatarUrl: undefined, // You could add avatars if available
          });
        }
      });

      setTeamMembers(Array.from(membersMap.values()));
    }
  }, [rawEvents]);

  // Filter events based on selected team members
  const filteredEvents = useMemo(() => {
    if (!rawEvents?.length || !session?.user?.id) return rawEvents;

    return rawEvents.filter((event) => {
      // If it's my event, check if "showMyself" is enabled
      if (event.userId === session.user.id) {
        return showMyself;
      }

      // Otherwise check if the member who created it is visible
      const creator = teamMembers.find((member) => member.id === event.userId);
      return creator?.isVisible ?? false;
    });
  }, [rawEvents, teamMembers, showMyself, session?.user?.id]);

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

  // Toggle visibility for a team member
  const toggleMemberVisibility = useCallback((memberId: string) => {
    setTeamMembers((prev) =>
      prev.map((member) =>
        member.id === memberId
          ? { ...member, isVisible: !member.isVisible }
          : member
      )
    );
  }, []);

  // Toggle showing current user's events
  const toggleShowMyself = useCallback(() => {
    setShowMyself((prev) => !prev);
  }, []);

  const formatDisplayDate = () => {
    if (!calendarRef.current?.control) return "";

    const calendar = calendarRef.current.control;
    const start = calendar.visibleStart();
    const end = calendar.visibleEnd().addDays(-1);

    if (viewType === "Day") {
      return start.toString("MMMM d, yyyy");
    } else {
      return `${start.toString("MMM d")} - ${end.toString("MMM d, yyyy")}`;
    }
  };

  // Get count of visible team members (excluding self)
  const visibleMembersCount = useMemo(() => {
    return teamMembers.filter(
      (member) => member.id !== session?.user?.id && member.isVisible
    ).length;
  }, [teamMembers, session?.user?.id]);

  // Enhance events with creator information
  const eventsWithCreatorInfo = useMemo(() => {
    return filteredEvents.map((event) => ({
      ...event,
      html: `<div>
        <div style="font-weight: 500;">${event.text}</div>
        ${
          event.userId !== session?.user?.id
            ? `<div style="font-size: 11px; opacity: 0.8;">
            ${event.user?.name || "Unknown"}
          </div>`
            : ""
        }
      </div>`,
    }));
  }, [filteredEvents, session?.user?.id]);

  // Memoize the calendar configuration
  const calendarConfig = useMemo(
    () => ({
      viewType: viewType,
      durationBarVisible: false,
      timeRangeSelectedHandling: "Disabled" as const,
      eventOverlapHandling: "Default",
      eventClickHandling: "Disabled" as const,
      eventMarginRight: 2,
      eventMoveHandling: "Disabled" as const,
      eventResizeHandling: "Disabled" as const,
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
      events: eventsWithCreatorInfo,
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
    [viewType, date, eventsWithCreatorInfo]
  );

  // Add state for draggable toolbar
  const [toolbarPosition, setToolbarPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);

  // Use refs to track drag state and initial positions
  const dragRef = useRef({
    isDragging: false,
    initialX: 0,
    initialY: 0,
    originalX: 0,
    originalY: 0,
  });

  // Add debug counter to force re-render if needed
  const [dragCounter, setDragCounter] = useState(0);

  // Initialize toolbar position to bottom center
  useEffect(() => {
    if (typeof window !== "undefined") {
      setToolbarPosition({
        x: window.innerWidth / 2 - (toolbarRef.current?.offsetWidth || 0) / 2,
        y: window.innerHeight - 80,
      });
    }
  }, []);

  // Debug effect to log position changes
  useEffect(() => {
    console.log("Toolbar position updated:", toolbarPosition);
  }, [toolbarPosition]);

  // Define these functions outside of handleDragStart
  const handleDragMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!dragRef.current.isDragging) return;

    console.log("Drag move happening");

    // Prevent default actions
    e.preventDefault();
    if (e.cancelable) e.stopPropagation();

    const currentX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const currentY = "touches" in e ? e.touches[0].clientY : e.clientY;

    const deltaX = currentX - dragRef.current.initialX;
    const deltaY = currentY - dragRef.current.initialY;

    console.log("Drag move deltas:", { deltaX, deltaY, currentX, currentY });

    const newX = dragRef.current.originalX + deltaX;
    const newY = dragRef.current.originalY + deltaY;

    console.log("Setting new position:", { newX, newY });

    setToolbarPosition({ x: newX, y: newY });
    setDragCounter((prev) => prev + 1);
  }, []);

  const handleDragEnd = useCallback(() => {
    console.log("Drag ended");
    dragRef.current.isDragging = false;
    setIsDragging(false);

    document.removeEventListener("mousemove", handleDragMove);
    document.removeEventListener("touchmove", handleDragMove);
    document.removeEventListener("mouseup", handleDragEnd);
    document.removeEventListener("touchend", handleDragEnd);
  }, [handleDragMove]);

  // Handle drag start
  const handleDragStart = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      console.log("Drag start event triggered");

      // Prevent default actions
      e.preventDefault();
      e.stopPropagation();

      // Set dragging state
      setIsDragging(true);
      dragRef.current.isDragging = true;

      // Get initial position
      const initialX = "touches" in e ? e.touches[0].clientX : e.clientX;
      const initialY = "touches" in e ? e.touches[0].clientY : e.clientY;

      console.log("Initial cursor position:", { initialX, initialY });

      // Store in ref
      dragRef.current.initialX = initialX;
      dragRef.current.initialY = initialY;
      dragRef.current.originalX = toolbarPosition.x;
      dragRef.current.originalY = toolbarPosition.y;

      console.log("Original toolbar position:", {
        originalX: dragRef.current.originalX,
        originalY: dragRef.current.originalY,
      });

      // Add event listeners
      document.addEventListener("mousemove", handleDragMove);
      document.addEventListener("touchmove", handleDragMove, {
        passive: false,
      });
      document.addEventListener("mouseup", handleDragEnd);
      document.addEventListener("touchend", handleDragEnd);
    },
    [toolbarPosition, handleDragMove, handleDragEnd]
  );

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Team Calendar</h2>
          <p className="text-muted-foreground">
            View your team&apos;s shared schedule and appointments
          </p>
        </div>
      </div>

      <div className="flex gap-2">
        <Card className="rounded-none flex-1">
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

          {/* Team member filter section (draggable) */}
          <div
            key={`toolbar-${dragCounter}`}
            ref={toolbarRef}
            className="fixed bg-white dark:bg-gray-800 rounded-full shadow-lg p-2 flex items-center gap-3 border z-50"
            style={{
              left: `${toolbarPosition.x}px`,
              top: `${toolbarPosition.y}px`,
              cursor: isDragging ? "grabbing" : "grab",
              userSelect: "none",
              touchAction: "none",
              transform: "translate3d(0,0,0)",
              willChange: "left, top",
              zIndex: 9999, // Ensure it's above everything
            }}
            onMouseDown={handleDragStart}
            onTouchStart={handleDragStart}
          >
            {/* Log position in DOM for debugging */}
            <div className="sr-only">
              Position: {JSON.stringify(toolbarPosition)}
            </div>

            <div
              className="flex items-center justify-center w-5 h-5 rounded-full bg-muted mr-1"
              style={{ cursor: "grab" }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="9" cy="7" r="1" />
                <circle cx="15" cy="7" r="1" />
                <circle cx="9" cy="12" r="1" />
                <circle cx="15" cy="12" r="1" />
                <circle cx="9" cy="17" r="1" />
                <circle cx="15" cy="17" r="1" />
              </svg>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                {teamMembers
                  .filter((m) => m.id !== session?.user?.id)
                  .slice(0, 4)
                  .map((member) => (
                    <TooltipProvider key={member.id}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Avatar
                            className={`h-8 w-8 border-2 cursor-pointer ${
                              !member.isVisible
                                ? "opacity-50"
                                : "border-primary"
                            }`}
                            onClick={() => toggleMemberVisibility(member.id)}
                          >
                            {member.avatarUrl ? (
                              <AvatarImage
                                src={member.avatarUrl}
                                alt={member.name}
                              />
                            ) : (
                              <AvatarFallback>
                                {member.name.charAt(0)}
                              </AvatarFallback>
                            )}
                          </Avatar>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{member.name}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ))}
                {teamMembers.filter((m) => m.id !== session?.user?.id).length >
                  4 && (
                  <Avatar className="h-8 w-8 border-2 border-primary">
                    <AvatarFallback>
                      +
                      {teamMembers.filter((m) => m.id !== session?.user?.id)
                        .length - 4}
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
              {visibleMembersCount > 0 && (
                <Badge variant="outline" className="ml-1">
                  {visibleMembersCount} Selected
                </Badge>
              )}
            </div>

            <div className="h-6 w-px bg-gray-300 dark:bg-gray-600" />

            <div className="flex items-center gap-2">
              <User className="h-4 w-4" />
              <span className="text-sm font-medium">Show Myself</span>
              <Switch checked={showMyself} onCheckedChange={toggleShowMyself} />
            </div>
          </div>
        </Card>

        {/* Team members side panel */}
        {teamMembers.length > 0 && (
          <div className="flex flex-col items-center gap-3 py-3 bg-background border rounded-lg w-[60px]">
            {teamMembers.map((member) => (
              <TooltipProvider key={member.id}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="relative">
                      <Avatar
                        className={`h-10 w-10 border-2 cursor-pointer transition-opacity ${
                          !member.isVisible ? "opacity-40" : "border-primary"
                        }`}
                        onClick={() => toggleMemberVisibility(member.id)}
                      >
                        {member.avatarUrl ? (
                          <AvatarImage
                            src={member.avatarUrl}
                            alt={member.name}
                          />
                        ) : (
                          <AvatarFallback>
                            {member.name.charAt(0)}
                          </AvatarFallback>
                        )}
                      </Avatar>
                      {member.id === session?.user?.id && (
                        <div className="absolute -top-1 -right-1 bg-primary rounded-full w-3 h-3" />
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent
                    side="left"
                    className="p-3 space-y-2 min-w-[150px] bg-background text-foreground border"
                  >
                    <div className="flex items-center justify-start gap-2">
                      <div className="font-medium">{member.name}</div>
                      {member.id === session?.user?.id && (
                        <Badge variant="outline" className="">
                          You
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center mt-2 justify-between gap-2">
                      <span className="text-xs">Show events</span>
                      <Switch
                        checked={member.isVisible}
                        onCheckedChange={() =>
                          toggleMemberVisibility(member.id)
                        }
                      />
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ))}
          </div>
        )}
      </div>

      {isLoading && <div>Loading calendar events...</div>}
    </>
  );
}
