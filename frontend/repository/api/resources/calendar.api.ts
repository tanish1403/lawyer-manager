import { resourceAPI } from "../common";
import { DayPilot } from "@daypilot/daypilot-lite-react";

// Define types for the calendar events
export interface CalendarEventDB {
  id: string;
  title: string;
  description?: string;
  start: number;
  end: number;
  color: string;
  eventType: string;
  visibleToTeam: boolean;
  userId: string;
  user?: { name: string };
  blocking: boolean; // Whether this event blocks time for bookings
}

export interface CalendarEvent {
  id: string;
  text: string;
  start: DayPilot.Date;
  end: DayPilot.Date;
  description?: string;
  backColor?: string;
  barColor?: string;
  eventType?: string;
  visibleToTeam?: boolean;
  userId?: string;
  user?: { name: string };
  blocking?: boolean; // Whether this event blocks time for bookings
}

export interface EventFormData {
  id: string;
  text: string;
  start: string;
  end: string;
  description: string;
  color: string;
  eventType: string;
  visibleToTeam: boolean;
  blocking: boolean; // Whether this event blocks time for bookings
}

interface GetEventsResponse {
  events: CalendarEventDB[];
}

interface CreateEventResponse {
  event: CalendarEventDB;
}

interface UpdateEventResponse {
  event: CalendarEventDB;
}

// Request types
interface CreateEventRequest {
  title: string;
  description?: string;
  start: number; // Unix timestamp in milliseconds
  end: number; // Unix timestamp in milliseconds
  color: string;
  eventType: string;
  visibleToTeam: boolean;
  blocking: boolean; // Whether this event blocks time for bookings
}

interface UpdateEventRequest {
  title?: string;
  description?: string;
  start?: number; // Unix timestamp in milliseconds
  end?: number; // Unix timestamp in milliseconds
  color?: string;
  eventType?: string;
  visibleToTeam?: boolean;
  blocking?: boolean; // Whether this event blocks time for bookings
}

// API function types
export type GetCalendarEventsAPIFn = (
  view?: string,
  lawFirmId?: number | null
) => Promise<CalendarEvent[]>;
export type CreateEventAPIFn = (
  data: CreateEventRequest
) => Promise<CalendarEventDB>;
export type UpdateEventAPIFn = (
  id: string,
  data: UpdateEventRequest
) => Promise<CalendarEventDB>;
export type DeleteEventAPIFn = (id: string) => Promise<boolean>;

// Convert DB event to DayPilot event format
const convertEventToDayPilotFormat = (
  event: CalendarEventDB
): CalendarEvent => {
  // Create JavaScript Date objects from timestamps
  const startDate = new Date(event.start);
  const endDate = new Date(event.end);

  // Format dates as ISO strings with timezone information preserved
  // The "YYYY-MM-DDThh:mm:ss" format is understood by DayPilot.Date
  const startStr = startDate.toISOString().substring(0, 19);
  const endStr = endDate.toISOString().substring(0, 19);

  // Get the local timezone offset in hours
  // getTimezoneOffset() returns minutes and is positive for negative UTC offsets
  // and negative for positive UTC offsets, so we need to invert the sign
  const timezoneOffsetHours = -new Date().getTimezoneOffset() / 60;

  return {
    id: event.id,
    text: event.title,
    // Create DayPilot dates with the browser's timezone offset
    start: new DayPilot.Date(startStr).addHours(timezoneOffsetHours),
    end: new DayPilot.Date(endStr).addHours(timezoneOffsetHours),
    description: event.description,
    backColor: event.color,
    barColor: event.color,
    eventType: event.eventType,
    visibleToTeam: event.visibleToTeam,
    userId: event.userId, // Preserve userId
    user: event.user, // Preserve user information
    blocking: event.blocking,
  };
};

// API implementation
export const getCalendarEventsAPI: GetCalendarEventsAPIFn = async (
  view = "my",
  lawFirmId = null
) => {
  // Build query parameters
  const params = new URLSearchParams();
  params.append("view", view);
  if (lawFirmId !== null) {
    params.append("lawFirmId", lawFirmId.toString());
  }

  const response = await resourceAPI.get<GetEventsResponse>(
    `/calendar?${params.toString()}`
  );

  if (!response.data?.events) return [];

  // Convert to DayPilot format
  return response.data.events.map(convertEventToDayPilotFormat);
};

export const createEventAPI: CreateEventAPIFn = async (
  data: CreateEventRequest
) => {
  const response = await resourceAPI.post<CreateEventResponse>(
    "/calendar",
    data
  );
  return response.data.event;
};

export const updateEventAPI: UpdateEventAPIFn = async (
  id: string,
  data: UpdateEventRequest
) => {
  const response = await resourceAPI.put<UpdateEventResponse>(
    `/calendar/${id}`,
    data
  );
  return response.data.event;
};

export const deleteEventAPI: DeleteEventAPIFn = async (id: string) => {
  await resourceAPI.delete(`/calendar/${id}`);
  return true;
};
