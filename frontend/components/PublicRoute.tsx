"use client";

import { redirect, usePathname } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { LoadingSpinner } from "./ui/loading-spinner";

// Routes that are accessible to both authenticated and unauthenticated users
const EXEMPT_ROUTES = [
  "/about",
  "/contact",
  "/privacy-policy",
  "/terms-of-service",
  "/help",
  "/faq",
];

export default function PublicRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, isPending } = authClient.useSession();
  const pathname = usePathname();

  if (isPending) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner className="h-8 w-8" />
      </div>
    );
  }

  // Allow access to exempt routes regardless of authentication status
  if (EXEMPT_ROUTES.includes(pathname)) {
    return <>{children}</>;
  }

  // Redirect authenticated users away from public routes (like login/register)
  if (session) {
    redirect("/dashboard");
  }

  return <>{children}</>;
}
