"use client";

import React, {
  createContext,
  useContext,
  ReactNode,
  useEffect,
  useState,
  useCallback,
} from "react";
import { authClient } from "@/lib/auth-client";

interface PermissionContextType {
  /**
   * Check if the user has permission to perform an action on a resource
   */
  hasPermission: (resource: string, action: string) => boolean;

  /**
   * User's role (orgAdmin, lawfirmAdmin, lawyer, etc.)
   */
  userRole: string | null;

  /**
   * Is the permission system still loading?
   */
  isLoading: boolean;

  /**
   * Error message if permission loading failed
   */
  error: string | null;

  /**
   * Refetch permissions manually (useful after role changes)
   */
  refetchPermissions: () => Promise<void>;
}

const PermissionContext = createContext<PermissionContextType>({
  hasPermission: () => false,
  userRole: null,
  isLoading: true,
  error: null,
  refetchPermissions: async () => {},
});

/**
 * Permission Provider component to wrap your application or routes
 */
export function PermissionProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending, refetch } = authClient.useSession();
  const [permissions, setPermissions] = useState<Record<string, string[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);

  // Fetch permissions from the API
  const fetchPermissions = useCallback(async () => {
    if (isPending) {
      // Still checking authentication, wait
      return;
    }

    setError(null);
    setIsLoading(true);

    if (session?.user) {
      try {
        // Fetch user's role and permissions
        const response = await fetch("/api/me/permissions");

        if (response.ok) {
          const data = await response.json();
          setPermissions(data.permissions);

          // Update the user role state
          setUserRole(session.user.designation || null);
        } else {
          const errorData = await response.json();
          console.error("Failed to fetch permissions:", errorData);
          setError(
            `Failed to load permissions: ${
              errorData.error || response.statusText
            }`
          );
        }
      } catch (error) {
        console.error("Failed to fetch permissions:", error);
        setError(
          `Failed to load permissions: ${
            error instanceof Error ? error.message : "Unknown error"
          }`
        );
      } finally {
        setIsLoading(false);
      }
    } else {
      // No authenticated user
      setUserRole(null);
      setPermissions({});
      setIsLoading(false);
    }
  }, [session, isPending]);

  // Fetch permissions when session changes
  useEffect(() => {
    fetchPermissions();
  }, [session, isPending, fetchPermissions]);

  // Watch for changes in user designation/role
  useEffect(() => {
    const currentRole = session?.user?.designation;

    // If the role has changed since our last state update, refetch permissions
    if (currentRole !== userRole && currentRole) {
      console.log(
        `User role changed from ${userRole} to ${currentRole}, refetching permissions`
      );
      fetchPermissions();
    }
  }, [fetchPermissions, session?.user?.designation, userRole]);

  // Manual refetch function that can be called after role changes
  const refetchPermissions = async () => {
    // First refetch the session to get the latest user data
    await refetch();
    // Then fetch the permissions
    await fetchPermissions();
  };

  // Permission check function
  const hasPermission = (resource: string, action: string): boolean => {
    // Special case: orgAdmin has all permissions
    if (userRole === "orgAdmin") return true;

    // Check if the user has the specific permission
    return Boolean(
      permissions[resource] && permissions[resource].includes(action)
    );
  };

  return (
    <PermissionContext.Provider
      value={{
        hasPermission,
        userRole,
        isLoading,
        error,
        refetchPermissions,
      }}
    >
      {children}
    </PermissionContext.Provider>
  );
}

/**
 * Hook to use permissions in components
 */
export function usePermission() {
  return useContext(PermissionContext);
}
