"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MyCalendar } from "./components/my-calendar";
import { OrganizationCalendar } from "./components/organization-calendar";
import { TeamCalendar } from "./components/team-calendar";
import { CalendarSettings } from "./components/calendar-settings";
import { Cog, AlertCircle } from "lucide-react";
import { usePermission } from "@/lib/contexts/permission-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function CalendarPage() {
  // Use the permission hook to check if user has access to certain features
  const { hasPermission, userRole, isLoading, error } = usePermission();

  // Determine which tabs should be visible based on permissions
  const canViewOrganizationCalendar =
    userRole === "orgAdmin" ||
    (hasPermission("calendar", "read") &&
      hasPermission("organization", "read"));

  const canViewTeamCalendar =
    userRole === "orgAdmin" ||
    userRole === "lawfirmAdmin" ||
    hasPermission("calendar", "read");

  // Set the default tab based on permissions
  let defaultTab = "my-calendar";
  if (canViewOrganizationCalendar) {
    defaultTab = "organization";
  } else if (canViewTeamCalendar) {
    defaultTab = "team";
  }

  // Show loading state while permissions are being determined
  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center h-[calc(100vh-48px)]">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading calendar...</p>
        </div>
      </div>
    );
  }

  // Show error state if permissions failed to load
  if (error) {
    return (
      <div className="p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <div className="mt-4">
          <p>You can still access your personal calendar:</p>
          <div className="mt-4">
            <MyCalendar />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 w-full min-h-[calc(100vh-48px)] max-w-full overflow-auto">
      <Tabs defaultValue={defaultTab} className="w-full">
        <TabsList className="mb-4">
          {canViewOrganizationCalendar && (
            <TabsTrigger value="organization">Organization</TabsTrigger>
          )}
          {canViewTeamCalendar && <TabsTrigger value="team">Team</TabsTrigger>}
          <TabsTrigger value="my-calendar">My Calendar</TabsTrigger>

          {/* Settings tab is visible to all users */}
          <TabsTrigger value="settings" className="ml-auto">
            <Cog className="h-4 w-4 mr-1" />
            Settings
          </TabsTrigger>
        </TabsList>

        {canViewOrganizationCalendar && (
          <TabsContent value="organization">
            <OrganizationCalendar />
          </TabsContent>
        )}

        {canViewTeamCalendar && (
          <TabsContent value="team">
            <TeamCalendar />
          </TabsContent>
        )}

        <TabsContent value="my-calendar">
          <MyCalendar />
        </TabsContent>

        <TabsContent value="settings">
          <CalendarSettings />
        </TabsContent>
      </Tabs>
    </div>
  );
}
