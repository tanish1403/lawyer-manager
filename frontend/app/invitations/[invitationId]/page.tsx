"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import {
  useGetInvitation,
  useAcceptInvitationMutation,
} from "@/repository/tanstack/invitation.query";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building, Calendar, Info, User } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function InvitationPage() {
  const { invitationId } = useParams();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Get invitation details
  const {
    data: invitation,
    isLoading,
    isError,
  } = useGetInvitation(invitationId as string);

  // Accept invitation mutation
  const acceptMutation = useAcceptInvitationMutation();

  // Handle invitation acceptance
  const handleAccept = async () => {
    try {
      setError(null);
      const result = await acceptMutation.mutateAsync(invitationId as string);
      setSuccess(result.message);
      // Redirect to dashboard after 2 seconds
      setTimeout(() => {
        router.push("/dashboard");
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to accept invitation");
    }
  };

  if (isLoading) {
    return (
      <div className="container max-w-lg mx-auto mt-12 p-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex justify-center items-center h-40">
              <p>Loading invitation details...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError || !invitation) {
    return (
      <div className="container max-w-lg mx-auto mt-12 p-4">
        <Card>
          <CardContent className="pt-6">
            <Alert variant="destructive">
              <Info className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>
                This invitation doesn&apos;t exist or has expired.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check if invitation is expired
  const isExpired = new Date() > new Date(invitation.expiresAt);

  // Check if invitation is already processed
  const isProcessed = invitation.status !== "pending";

  return (
    <div className="container max-w-lg mx-auto mt-12 p-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Organization Invitation</CardTitle>
            <Badge
              variant={
                isExpired
                  ? "destructive"
                  : isProcessed
                  ? "outline"
                  : "secondary"
              }
            >
              {isExpired ? "Expired" : invitation.status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {success && (
            <Alert className="bg-green-50 border-green-200">
              <Info className="h-4 w-4 text-green-600" />
              <AlertTitle className="text-green-800">Success!</AlertTitle>
              <AlertDescription className="text-green-700">
                {success}
              </AlertDescription>
            </Alert>
          )}

          {error && (
            <Alert variant="destructive">
              <Info className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Building className="h-5 w-5 text-primary" />
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Organization</p>
                <p className="font-medium">{invitation.organization.name}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <User className="h-5 w-5 text-primary" />
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Invited As</p>
                <p className="font-medium">{invitation.role || "Member"}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-primary" />
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Expires On</p>
                <p className="font-medium">
                  {new Date(invitation.expiresAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            {invitation.lawFirmName && (
              <div className="border p-4 rounded-md mt-4">
                <p className="font-medium mb-2">New Law Firm Details:</p>
                <div className="space-y-2">
                  <p className="text-sm">Name: {invitation.lawFirmName}</p>
                  {invitation.lawFirmAddress && (
                    <p className="text-sm">
                      Address: {invitation.lawFirmAddress}
                    </p>
                  )}
                  {invitation.lawFirmPhone && (
                    <p className="text-sm">Phone: {invitation.lawFirmPhone}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => router.push("/dashboard")}>
            Cancel
          </Button>
          <Button
            onClick={handleAccept}
            disabled={
              isExpired || isProcessed || acceptMutation.isPending || !!success
            }
          >
            {acceptMutation.isPending ? "Processing..." : "Accept Invitation"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
