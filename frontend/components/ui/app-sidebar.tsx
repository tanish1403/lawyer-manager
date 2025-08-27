"use client";

import Link from "next/link";
import {
  Calendar,
  FileText,
  FilePlus,
  Folder,
  Home,
  LogOut,
  Mail,
  Scale,
  Settings,
  User2,
  Users,
  Clock,
  BarChart2,
  Newspaper,
  Briefcase,
  MessageSquare,
  ArrowUpCircle,
  Edit,
  ChevronUp,
  ShoppingBag,
  Building2Icon,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { authClient } from "@/lib/auth-client";

// Main items for the sidebar
const sidebarItems = [
  { title: "Overview", url: "/dashboard/overview", icon: Home },
  { title: "Cases", url: "/dashboard/cases", icon: Folder },
  { title: "Calendar", url: "/dashboard/calendar", icon: Calendar },
  { title: "Tasks", url: "/dashboard/tasks", icon: FilePlus },
  { title: "Documents", url: "/dashboard/documents", icon: FileText },
  { title: "Forms", url: "/dashboard/forms", icon: Edit },
  { title: "Legal Drafts", url: "/dashboard/legal-drafts", icon: Briefcase },
  { title: "E-File", url: "/dashboard/efile", icon: ArrowUpCircle },
  {
    title: "Communications",
    url: "/dashboard/communications",
    icon: MessageSquare,
  },
  { title: "Contacts", url: "/dashboard/contacts", icon: Mail },
  { title: "Clients", url: "/dashboard/clients", icon: Users },
  { title: "Staff", url: "/dashboard/staff", icon: User2 },
  { title: "Billing", url: "/dashboard/billing", icon: Scale },
  { title: "Analytics", url: "/dashboard/analytics", icon: BarChart2 },
  { title: "News Feed", url: "/dashboard/news-feed", icon: Newspaper },
  { title: "Marketing", url: "/dashboard/marketing", icon: ShoppingBag },
  { title: "Marketplace", url: "/dashboard/marketplace", icon: ShoppingBag },
  { title: "Timesheet", url: "/dashboard/timesheet", icon: Clock },
  {
    title: "Organizations",
    url: "/dashboard/organizations",
    icon: Building2Icon,
  },
];

export function AppSidebar() {
  const { data: session, isPending, error } = authClient.useSession();
  if (isPending) {
    return <div>Loading...</div>;
  }
  if (error) {
    return <div>Error: {error.message}</div>;
  }
  return (
    <Sidebar>
      <SidebarContent>
        <SidebarGroup>
          {/* App Logo / Label */}
          <SidebarGroupLabel className="mb-2">
            <Link
              href="/dashboard"
              className="mr-6 hidden lg:flex"
              prefetch={false}
            >
              {/* Replace Scale icon if you prefer a different logo */}
              <Scale className="h-6 w-6" />
              <span className="sr-only">CloverQ</span>
            </Link>
          </SidebarGroupLabel>

          {/* Main Menu Items */}
          <SidebarGroupContent>
            <SidebarMenu>
              {sidebarItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          {/* User / Profile Dropdown */}
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton>
                  <User2 /> {session?.user?.name}
                  <ChevronUp className="ml-auto" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                className="w-[--radix-popper-anchor-width]"
              >
                <DropdownMenuItem>
                  <SidebarMenuButton asChild>
                    <Link href="/account">
                      <User2 />
                      <span>Account</span>
                    </Link>
                  </SidebarMenuButton>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <SidebarMenuButton asChild>
                    <Link href="/settings">
                      <Settings />
                      <span>Settings</span>
                    </Link>
                  </SidebarMenuButton>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <SidebarMenuButton asChild>
                    <Link href="/logout">
                      <LogOut />
                      <span>Sign out</span>
                    </Link>
                  </SidebarMenuButton>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
