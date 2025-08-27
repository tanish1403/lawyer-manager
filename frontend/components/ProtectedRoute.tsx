"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { LoadingSpinner } from "./ui/loading-spinner";
import { useEffect, useState } from "react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
  fallbackUrl?: string;
}

export default function ProtectedRoute({
  children,
  allowedRoles = ["lawyer", "client", "orgAdmin"],
  fallbackUrl = "/login",
}: ProtectedRouteProps) {
  const { data: session, isPending, error } = authClient.useSession();
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    // Don't make any decisions while still loading
    if (isPending) return;

    // Handle authentication/authorization in order of priority
    if (error) {
      console.error("Authentication error:", error);
      router.push("/error?message=Authentication%20failed");
      return;
    }

    if (!session) {
      // User is not logged in
      router.push(fallbackUrl);
      return;
    }

    // Check if user has an allowed role
    const hasAllowedRole = allowedRoles.includes(session.user.designation);

    if (!hasAllowedRole) {
      // User is logged in but doesn't have the right role
      const redirectUrl =
        session.user.designation === "client"
          ? "/client-dashboard"
          : "/dashboard";

      router.push(redirectUrl);
      return;
    }

    // User is authenticated and authorized
    setIsAuthorized(true);
  }, [session, isPending, error, allowedRoles, router, fallbackUrl]);

  // Show loading state while pending or when authorization state is unknown
  if (isPending || isAuthorized === null) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner className="h-8 w-8" />
      </div>
    );
  }

  // Only render children when we're sure the user is authorized
  return isAuthorized ? <>{children}</> : null;
}
