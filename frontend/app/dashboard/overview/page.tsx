import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function DashboardOverviewPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">
          Dashboard Overview
        </h1>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border bg-card p-6">
          <h3 className="mb-4 text-lg font-medium">Welcome to CloverQ</h3>
          <p className="mb-4 text-sm text-muted-foreground">
            This is your dashboard overview. Most features are currently under
            development. Click on any sidebar item to see the coming soon page.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/cases">View Cases</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
