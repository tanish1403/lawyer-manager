"use client";

import ProtectedRoute from "@/components/ProtectedRoute";

export default function ClientDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ProtectedRoute allowedRoles={["client"]}>{children}</ProtectedRoute>;
}
