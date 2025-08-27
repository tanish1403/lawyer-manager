import { AppSidebar } from "@/components/ui/app-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import ProtectedRoute from "@/components/ProtectedRoute";
export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ProtectedRoute allowedRoles={["lawyer", "orgAdmin"]}>
      <SidebarProvider>
        <AppSidebar />
        <SidebarTrigger />
        <div className="h-screen flex flex-col w-full">
          <main className="flex-1 flex flex-col items-center overflow-auto">
            {children}
          </main>
        </div>
      </SidebarProvider>
    </ProtectedRoute>
  );
}
