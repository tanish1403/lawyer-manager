"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Mail, Clock, X } from "lucide-react";

// Assuming you have this query function
const useGetOrganizationInvitations = (organizationId: string) => {
  return useQuery({
    queryKey: ["organizations", organizationId, "invitations"],
    queryFn: async () => {
      const response = await fetch(
        `/api/organizations/${organizationId}/invitations`
      );
      const data = await response.json();
      return data.invitations;
    },
  });
};

// Add this interface based on your Prisma schema
interface Invitation {
  id: string;
  organizationId: string;
  email: string;
  role?: string;
  status: string;
  expiresAt: Date | string;
  inviterId: string;
  lawFirmName?: string;
  lawFirmAddress?: string;
  lawFirmPhone?: string;
  lawFirmId?: number;
}

interface PendingInvitationsProps {
  organizationId: string;
}

export function PendingInvitations({
  organizationId,
}: PendingInvitationsProps) {
  const { data: invitations, isLoading } =
    useGetOrganizationInvitations(organizationId);

  if (isLoading) {
    return <div>Loading invitations...</div>;
  }

  if (!invitations || invitations.length === 0) {
    return null;
  }

  const pendingInvitations = invitations.filter(
    (inv: Invitation) => inv.status === "pending"
  );

  if (pendingInvitations.length === 0) {
    return null;
  }

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Mail className="h-5 w-5 text-primary" />
          Pending Invitations
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {pendingInvitations.map((invitation: Invitation) => (
            <div
              key={invitation.id}
              className="flex justify-between items-center p-3 border rounded-md"
            >
              <div>
                <div className="font-medium">{invitation.email}</div>
                <div className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                  <Clock className="h-3.5 w-3.5" />
                  Expires {new Date(invitation.expiresAt).toLocaleDateString()}
                </div>
                {invitation.lawFirmName && (
                  <Badge variant="outline" className="mt-2">
                    {invitation.lawFirmName}
                  </Badge>
                )}
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                  <X className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                  <Mail className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
