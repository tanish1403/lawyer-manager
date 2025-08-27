"use client";

import { queryClient } from "@/repository/common";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { PermissionProvider } from "@/lib/contexts/permission-context";

export default function Provider({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <PermissionProvider>
        <ReactQueryDevtools initialIsOpen={false} />
        {children}
      </PermissionProvider>
    </QueryClientProvider>
  );
}
