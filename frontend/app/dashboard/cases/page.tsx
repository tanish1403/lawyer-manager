"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { CreateCaseModal } from "@/app/dashboard/cases/create-case-modal";
import { useQuery } from "@tanstack/react-query";
import { getCasesQuery } from "@/repository/tanstack/cases.query";

export default function CasesPage() {
  const { data: cases, isLoading, isError } = useQuery(getCasesQuery());

  if (isLoading || !cases) {
    return (
      <div className="flex justify-center items-center h-screen">
        <LoadingSpinner className="h-8 w-8" />
      </div>
    );
  }

  if (isError) {
    return <div>Error fetching cases</div>;
  }

  return (
    <div className="min-h-screen bg-background w-full">
      {/* Main Content */}
      <main className="p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Case Insights</h2>
            <p className="text-muted-foreground">
              Manage and track all your cases in detail
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline">Send Intake Form</Button>
            <CreateCaseModal />
          </div>
        </div>
        {/* Cases Table */}
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Case ID</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Created By</TableHead>
                <TableHead>Assigned Lawyers</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cases.map((case_) => (
                <TableRow
                  key={case_.caseId}
                  className="cursor-pointer hover:bg-muted/60"
                  onClick={() =>
                    (window.location.href = `/dashboard/cases/${case_.caseId}`)
                  }
                >
                  <TableCell className="font-medium">{case_.caseId}</TableCell>
                  <TableCell>{case_.caseTitle}</TableCell>
                  <TableCell>{case_.caseType}</TableCell>
                  <TableCell>
                    {case_.caseClientRelations
                      .map((rel) => rel.client.name)
                      .join(", ")}
                  </TableCell>
                  <TableCell>{case_.caseCreatedBy.name || "Unknown"}</TableCell>
                  <TableCell>
                    {case_.caseLawyerRelations.length > 0 ? (
                      case_.caseLawyerRelations
                        .map((rel) => rel.lawyer.user.name)
                        .join(", ")
                    ) : (
                      <span className="text-muted-foreground">
                        No lawyer assigned
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        case_.casePriority.toLowerCase() === "high"
                          ? "destructive"
                          : "secondary"
                      }
                    >
                      {case_.casePriority}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {new Date(case_.createdAt).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </main>
    </div>
  );
}
