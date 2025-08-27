"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  useGetOrganization,
  useDeleteOrganizationMutation,
} from "@/repository/tanstack/organization.query";
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Building,
  User,
  Phone,
  MapPin,
  Calendar,
} from "lucide-react";
import Image from "next/image";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { InviteLawFirmDialog } from "./InviteLawFirmDialog";
import { PendingInvitations } from "./PendingInvitations";

export function OrganizationCard() {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const { data: organization, isLoading } = useGetOrganization();
  const deleteMutation = useDeleteOrganizationMutation();
  const [expandedLawFirmId, setExpandedLawFirmId] = useState<number | null>(
    null
  );

  const handleDelete = () => {
    if (organization?.id) {
      deleteMutation.mutate(organization.id, {
        onSuccess: () => setShowDeleteDialog(false),
      });
    }
  };

  if (isLoading) {
    return (
      <Card className="w-full p-6">
        <CardContent>Loading organization details...</CardContent>
      </Card>
    );
  }

  if (!organization || organization.lawFirms.length === 0) {
    return (
      <Card className="w-full p-6">
        <CardContent>No organization found.</CardContent>
      </Card>
    );
  }

  const formattedDate = organization.createdAt
    ? new Date(organization.createdAt).toLocaleString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "numeric",
        hour12: true,
      })
    : "Unknown date";

  return (
    <Card className="w-full shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xl font-bold">{organization.name}</CardTitle>
        <div className="flex space-x-2">
          <InviteLawFirmDialog organizationId={organization.id} />
          <Button
            variant="destructive"
            onClick={() => setShowDeleteDialog(true)}
            size="sm"
          >
            Delete
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Slug</p>
            <p className="font-medium">{organization.slug}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Created At</p>
            <p className="font-medium">{formattedDate}</p>
          </div>
        </div>

        {organization.metadata && (
          <div>
            <p className="text-sm text-muted-foreground">Metadata ID</p>
            <p className="font-mono text-sm">{organization.metadata}</p>
          </div>
        )}

        {organization.logo && (
          <div>
            <p className="text-sm text-muted-foreground">Logo</p>
            <div className="h-12 w-12 mt-1">
              <Image
                src={organization.logo}
                alt={`${organization.name} logo`}
                className="h-full w-full object-contain"
                width={100}
                height={100}
              />
            </div>
          </div>
        )}

        {/* Law Firms Section */}
        {organization.lawFirms && organization.lawFirms.length > 0 && (
          <div className="border rounded-md p-4">
            <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Building className="h-5 w-5 text-primary" />
              Associated Law Firms
            </h3>

            <div className="space-y-4">
              {organization.lawFirms.map((lawFirm) => (
                <Collapsible
                  key={lawFirm.lawFirmId}
                  className="border rounded-md overflow-hidden"
                  open={expandedLawFirmId === lawFirm.lawFirmId}
                  onOpenChange={() => {
                    setExpandedLawFirmId(
                      expandedLawFirmId === lawFirm.lawFirmId
                        ? null
                        : lawFirm.lawFirmId
                    );
                  }}
                >
                  <CollapsibleTrigger className="flex w-full justify-between items-center p-3 hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-base">{lawFirm.name}</h4>
                      <Badge variant="outline" className="ml-2">
                        {lawFirm.lawyers?.length || 0} lawyers
                      </Badge>
                    </div>
                    {expandedLawFirmId === lawFirm.lawFirmId ? (
                      <ChevronDown className="h-5 w-5 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    )}
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <div className="p-4 bg-muted/30 border-t">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex items-start gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div>
                            <p className="text-xs text-muted-foreground">
                              Address
                            </p>
                            <p className="text-sm">{lawFirm.address}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <Phone className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div>
                            <p className="text-xs text-muted-foreground">
                              Phone
                            </p>
                            <p className="text-sm">{lawFirm.phoneNumber}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div>
                            <p className="text-xs text-muted-foreground">
                              Created
                            </p>
                            <p className="text-sm">
                              {new Date(lawFirm.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div>
                            <p className="text-xs text-muted-foreground">
                              Updated
                            </p>
                            <p className="text-sm">
                              {new Date(lawFirm.updatedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Lawyers Section */}
                      {lawFirm.lawyers && lawFirm.lawyers.length > 0 && (
                        <div className="mt-4">
                          <h5 className="text-sm font-medium flex items-center gap-2 mb-3">
                            <User className="h-4 w-4 text-primary" />
                            Lawyers
                          </h5>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {lawFirm.lawyers.map((lawyer) => (
                              <Collapsible
                                key={lawyer.lawyerId}
                                className="border rounded-md bg-background"
                              >
                                <CollapsibleTrigger className="flex w-full justify-between items-center p-3 hover:bg-muted/20 transition-colors">
                                  <div className="flex flex-col text-left">
                                    <span className="font-medium">
                                      {lawyer.user.name}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                      {lawyer.user.email}
                                    </span>
                                  </div>
                                  <Badge className="bg-primary/10 hover:bg-primary/15 text-primary border-primary/20">
                                    {lawyer.yearsOfExperience} yrs exp
                                  </Badge>
                                </CollapsibleTrigger>

                                <CollapsibleContent>
                                  <div className="border-t p-3 grid grid-cols-2 gap-3 bg-muted/10">
                                    <div>
                                      <p className="text-xs text-muted-foreground">
                                        Bar Number
                                      </p>
                                      <p className="text-sm font-mono">
                                        {lawyer.barNumber}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-muted-foreground">
                                        License State
                                      </p>
                                      <p className="text-sm">
                                        {lawyer.licenseState}
                                      </p>
                                    </div>
                                  </div>
                                </CollapsibleContent>
                              </Collapsible>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              ))}
            </div>
          </div>
        )}
      </CardContent>

      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Confirm Deletion
            </DialogTitle>
          </DialogHeader>
          <p>
            Are you sure you want to delete {organization.name}? This action
            cannot be undone.
          </p>
          <DialogFooter className="flex space-x-2 pt-4">
            <Button
              variant="outline"
              onClick={() => setShowDeleteDialog(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {organization.id && (
        <PendingInvitations organizationId={organization.id} />
      )}
    </Card>
  );
}
