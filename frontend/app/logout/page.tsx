"use client";

import { useEffect } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { authClient } from "@/lib/auth-client";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

export default function LogoutPage() {
  useEffect(() => {
    authClient.signOut();
  }, []);

  return (
    <ProtectedRoute>
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner className="h-8 w-8" />
      </div>
    </ProtectedRoute>
  );
}
