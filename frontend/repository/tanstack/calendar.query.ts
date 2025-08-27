import { queryOptions, useMutation, useQuery } from "@tanstack/react-query";
import {
  getCalendarEventsAPI,
  createEventAPI,
  updateEventAPI,
  deleteEventAPI,
} from "../api/resources/calendar.api";
import {
  getCalendarSettingsAPI,
  updateCalendarSettingsAPI,
} from "../api/resources/calendar-settings.api";
import { queryClient } from "../common";

// Query key factory
const calendarKeys = {
  all: ["calendar"] as const,
  view: (view: string) => [...calendarKeys.all, "view", view] as const,
  lawFirm: (view: string, lawFirmId: number | null) =>
    [...calendarKeys.view(view), "lawFirm", lawFirmId] as const,
  settings: () => [...calendarKeys.all, "settings"] as const,
};

// Get calendar events query
export const getCalendarEventsQuery = (
  view: string = "my",
  lawFirmId: number | null = null
) => {
  return queryOptions({
    queryKey:
      lawFirmId !== null
        ? calendarKeys.lawFirm(view, lawFirmId)
        : calendarKeys.view(view),
    queryFn: () => getCalendarEventsAPI(view, lawFirmId),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

// Hook for getting calendar events
export const useCalendarEvents = (
  view: string = "my",
  lawFirmId: number | null = null
) => {
  return useQuery(getCalendarEventsQuery(view, lawFirmId));
};

// Create event mutation
export const useCreateEventMutation = () => {
  return useMutation({
    mutationFn: createEventAPI,
    onSuccess: () => {
      // Invalidate relevant queries after mutation
      queryClient.invalidateQueries({
        queryKey: calendarKeys.all,
      });
    },
  });
};

// Update event mutation
export const useUpdateEventMutation = () => {
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Parameters<typeof updateEventAPI>[1];
    }) => updateEventAPI(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: calendarKeys.all,
      });
    },
  });
};

// Delete event mutation
export const useDeleteEventMutation = () => {
  return useMutation({
    mutationFn: deleteEventAPI,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: calendarKeys.all,
      });
    },
  });
};

// Calendar Settings Queries and Mutations

// Get calendar settings query
export const getCalendarSettingsQuery = () => {
  return queryOptions({
    queryKey: calendarKeys.settings(),
    queryFn: getCalendarSettingsAPI,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

// Hook for getting calendar settings
export const useCalendarSettings = () => {
  return useQuery(getCalendarSettingsQuery());
};

// Update calendar settings mutation
export const useUpdateCalendarSettingsMutation = () => {
  return useMutation({
    mutationFn: updateCalendarSettingsAPI,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: calendarKeys.settings(),
      });
    },
  });
};
