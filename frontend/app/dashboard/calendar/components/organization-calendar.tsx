"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetOrganization } from "@/repository/tanstack/organization.query";
import { DayPilot, DayPilotCalendar } from "@daypilot/daypilot-lite-react";
import { Button } from "@/components/ui/button";
import {
  Building,
  Calendar,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useRef, useCallback, useMemo, useEffect } from "react";
import { useCalendarEvents } from "@/repository/tanstack/calendar.query";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { authClient } from "@/lib/auth-client";
import "../calendar-styles.css";

// Interface for team member
interface TeamMember {
  id: string;
  name: string;
  isVisible: boolean;
  avatarUrl?: string;
}

export function OrganizationCalendar() {
  const { data: organization, isLoading: isLoadingOrg } = useGetOrganization();
  const [selectedLawFirmId, setSelectedLawFirmId] = useState<number | null>(
    null
  );
  const { data: session } = authClient.useSession();

  // Calendar states
  const calendarRef = useRef<DayPilotCalendar | null>(null);
  const [viewType, setViewType] = useState<"Day" | "Week" | "WorkWeek">("Week");
  const [date, setDate] = useState<DayPilot.Date>(new DayPilot.Date());

  // Team members state
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [showMyself, setShowMyself] = useState(true);

  // Replace view parameter to specify "organization" view when fetching events
  const { data: rawEvents = [], isLoading: isLoadingEvents } =
    useCalendarEvents(
      selectedLawFirmId ? "organization" : "organization",
      selectedLawFirmId
    );

  // Extract unique team members from events and initialize visibility
  useEffect(() => {
    if (selectedLawFirmId && rawEvents.length > 0) {
      const membersMap = new Map<string, TeamMember>();

      rawEvents.forEach((event) => {
        if (event.userId && !membersMap.has(event.userId)) {
          const creatorName = event.user?.name || "Unknown";

          membersMap.set(event.userId, {
            id: event.userId,
            name: creatorName,
            isVisible: true, // All visible by default
            avatarUrl: undefined,
          });
        }
      });

      setTeamMembers(Array.from(membersMap.values()));
    }
  }, [rawEvents, selectedLawFirmId]);

  // Filter events based on selected team members
  const filteredEvents = useMemo(() => {
    if (!rawEvents?.length || !session?.user?.id || !selectedLawFirmId)
      return rawEvents;

    return rawEvents.filter((event) => {
      // If it's my event, check if "showMyself" is enabled
      if (event.userId === session.user.id) {
        return showMyself;
      }

      // Otherwise check if the member who created it is visible
      const creator = teamMembers.find((member) => member.id === event.userId);
      return creator?.isVisible ?? false;
    });
  }, [
    rawEvents,
    teamMembers,
    showMyself,
    session?.user?.id,
    selectedLawFirmId,
  ]);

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

  // Render law firms list when no firm is selected
  if (!selectedLawFirmId) {
    return (
      <div className="space-y-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold">Organization Calendar</h2>
          <p className="text-muted-foreground">
            View calendars for all law firms in your organization
          </p>
        </div>

        {isLoadingOrg ? (
          <div className="flex items-center justify-center h-64">
            <p>Loading organization data...</p>
          </div>
        ) : !organization?.lawFirms?.length ? (
          <Card>
            <CardHeader>
              <CardTitle>No Law Firms Found</CardTitle>
            </CardHeader>
            <CardContent>
              <p>
                There are no law firms in this organization yet. Add a law firm
                to view its calendar.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {organization.lawFirms.map((lawFirm) => (
              <Card
                key={lawFirm.lawFirmId}
                className="cursor-pointer hover:border-primary transition-colors"
                onClick={() => setSelectedLawFirmId(lawFirm.lawFirmId)}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2">
                    <Building className="h-5 w-5 text-primary" />
                    {lawFirm.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm text-muted-foreground mb-3">
                    {lawFirm.address}
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex -space-x-2">
                      {lawFirm.lawyers?.slice(0, 4).map((lawyer) => (
                        <Avatar
                          key={lawyer.lawyerId}
                          className="h-8 w-8 border-2 border-background"
                        >
                          <AvatarFallback>
                            {lawyer.user.name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                      ))}
                      {lawFirm.lawyers.length > 4 && (
                        <Avatar className="h-8 w-8 border-2 border-background">
                          <AvatarFallback>
                            +{lawFirm.lawyers.length - 4}
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                    <Badge variant="outline">
                      {lawFirm.lawyers.length}{" "}
                      {lawFirm.lawyers.length === 1 ? "member" : "members"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Find the selected law firm
  const selectedLawFirm = organization?.lawFirms?.find(
    (firm) => firm.lawFirmId === selectedLawFirmId
  );

  // Render team calendar view for the selected law firm
  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedLawFirmId(null)}
              className="mb-2"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Back to Law Firms
            </Button>
          </div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Building className="h-6 w-6 text-primary" />
            {selectedLawFirm?.name} Calendar
          </h2>
          <p className="text-muted-foreground">
            View schedules and events for {selectedLawFirm?.name} team members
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
          <CardContent className="p-0 h-[calc(100vh-260px)] overflow-hidden">
            {isLoadingEvents ? (
              <div className="h-full flex items-center justify-center">
                <p>Loading calendar events...</p>
              </div>
            ) : (
              <ScrollArea className="h-full w-full calendar-content-wrapper">
                <DayPilotCalendar {...calendarConfig} ref={calendarRef} />
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* Team members side panel */}
        {selectedLawFirmId && teamMembers.length > 0 && (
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

      {/* Add this near the team members panel, after the Card component */}
      {selectedLawFirmId && (
        <div className="fixed bottom-6 right-6 bg-white dark:bg-gray-800 rounded-full shadow-lg p-2 flex items-center gap-3 border z-50">
          <div className="flex items-center gap-2">
            <Building className="h-4 w-4" />
            <span className="text-sm font-medium">Show Myself</span>
            <Switch checked={showMyself} onCheckedChange={toggleShowMyself} />
          </div>
          {visibleMembersCount > 0 && (
            <Badge variant="outline" className="ml-1">
              {visibleMembersCount} team member
              {visibleMembersCount !== 1 ? "s" : ""}
            </Badge>
          )}
        </div>
      )}
    </>
  );
}
