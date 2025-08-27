import { resourceAPI } from "../common";

// Types for calendar settings
export interface WeekdayAvailability {
  enabled: boolean;
  startTime: string;
  endTime: string;
}

export interface CalendarSettingsData {
  id: string;
  userId: string;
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
  bookingLinkId: string;
  shareEnabled: boolean;
  meetingName: string;
  meetingDescription?: string;
  bookingUrl: string; // This is generated on the server
  createdAt: string;
  updatedAt: string;
}

interface GetCalendarSettingsResponse {
  settings: CalendarSettingsData;
}

interface UpdateCalendarSettingsRequest {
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
  meetingDescription?: string;
}

interface UpdateCalendarSettingsResponse {
  settings: CalendarSettingsData;
}

// API function types
export type GetCalendarSettingsAPIFn = () => Promise<CalendarSettingsData>;
export type UpdateCalendarSettingsAPIFn = (
  data: UpdateCalendarSettingsRequest
) => Promise<CalendarSettingsData>;

// API implementations
export const getCalendarSettingsAPI: GetCalendarSettingsAPIFn = async () => {
  const response = await resourceAPI.get<GetCalendarSettingsResponse>(
    "/calendar/settings"
  );

  if (!response.data?.settings) {
    throw new Error("Failed to fetch calendar settings");
  }

  return response.data.settings;
};

export const updateCalendarSettingsAPI: UpdateCalendarSettingsAPIFn = async (
  data: UpdateCalendarSettingsRequest
) => {
  const response = await resourceAPI.put<UpdateCalendarSettingsResponse>(
    "/calendar/settings",
    data
  );

  if (!response.data?.settings) {
    throw new Error("Failed to update calendar settings");
  }

  return response.data.settings;
};
