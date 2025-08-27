"use client";

import { use } from "react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FolderIcon, PlusIcon, UploadIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { useQuery } from "@tanstack/react-query";
import {
  getCaseByIdQuery,
  getOrganizationLawyersQuery,
  useAssignLawyerToCaseMutation,
} from "@/repository/tanstack/cases.query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { useCreateCaseContactMutation } from "@/repository/tanstack/cases.query";
import { IntakeFormDialog } from "./intake-form-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectLabel,
  SelectSeparator,
  SelectGroup,
} from "@/components/ui/select";

interface PageProps {
  params: Promise<{ caseId: string }>;
}

interface CaseContact {
  name: string;
  email: string;
  createdAt: string;
}

interface ClientRelation {
  client: {
    name: string;
    email: string;
  };
}

interface LawyerRelation {
  lawyer: {
    barNumber: string;
    licenseState: string;
    user: {
      name: string;
    };
  };
}

interface Lawyer {
  lawyerId: number;
  user: {
    name: string;
  };
  barNumber: string;
}

interface LawFirmGroup {
  lawFirmId: number;
  lawFirmName: string;
  lawyers: Lawyer[];
}

export default function CaseDetailsPage({ params: paramsPromise }: PageProps) {
  const params = use(paramsPromise);
  const { data: caseData, isLoading } = useQuery(
    getCaseByIdQuery(parseInt(params.caseId))
  );

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <LoadingSpinner className="h-8 w-8" />
      </div>
    );
  }

  if (!caseData) {
    return <div>Case not found</div>;
  }

  const contacts = (caseData.caseContacts || []) as CaseContact[];

  return (
    <div className="p-6 w-full">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Case Insights</h2>
          <p className="text-muted-foreground">
            Manage and track all your cases in detail
          </p>
        </div>
        <div className="flex gap-2">
          <IntakeFormDialog caseId={params.caseId} />
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="contacts">Contacts</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
          <TabsTrigger value="intake-form">Intake Form</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Client Information</CardTitle>
              </CardHeader>
              <CardContent>
                {caseData.caseClientRelations.map((rel: ClientRelation) => (
                  <div key={rel.client.name} className="space-y-1">
                    <h3 className="font-medium">{rel.client.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {rel.client.email}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Assigned Lawyers</CardTitle>
                <AssignLawyerDialog caseId={parseInt(params.caseId)} />
              </CardHeader>
              <CardContent>
                {caseData.caseLawyerRelations.length > 0 ? (
                  <div className="space-y-3">
                    {caseData.caseLawyerRelations.map((rel: LawyerRelation) => (
                      <div
                        key={rel.lawyer.barNumber}
                        className="flex items-center justify-between"
                      >
                        <div className="space-y-1">
                          <h3 className="font-medium">
                            {rel.lawyer.user.name}
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            Bar: {rel.lawyer.barNumber} (
                            {rel.lawyer.licenseState})
                          </p>
                        </div>
                        {/* Optional: Add a remove button here */}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-muted-foreground">
                    No lawyers assigned
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Case Status</CardTitle>
              </CardHeader>
              <CardContent>
                <Badge>Active</Badge>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        <TabsContent value="timeline">{/* <Timeline /> */}</TabsContent>
        <TabsContent value="contacts">
          <div className="flex justify-end items-center mb-4">
            <AddContactDialog paramsPromise={paramsPromise} />
          </div>
          {contacts.length > 0 ? (
            <div className="space-y-4">
              {contacts.map((contact, index) => (
                <Card key={`${contact.email}-${index}`}>
                  <CardContent className="flex items-center justify-between p-6">
                    <div className="flex items-center space-x-4">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>{contact.name[0]}</AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="font-semibold">{contact.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {contact.email}
                        </p>
                      </div>
                    </div>
                    <Badge>contact</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-6 text-center text-muted-foreground">
                No contacts added yet
              </CardContent>
            </Card>
          )}
        </TabsContent>
        <TabsContent value="documents">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-4">
            <Card>
              <CardHeader>
                <CardTitle>Total Documents</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">5</div>
                <p className="text-xs text-muted-foreground">Across 2 cases</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Storage Used</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">11.5 MB</div>
                <Progress value={15} className="mt-2" />
                <p className="text-xs text-muted-foreground">
                  of 1000 MB total storage
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Document Types</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>pdf</span>
                    <span>2</span>
                  </div>
                  <div className="flex justify-between">
                    <span>jpg</span>
                    <span>1</span>
                  </div>
                  <div className="flex justify-between">
                    <span>docx</span>
                    <span>1</span>
                  </div>
                  <div className="flex justify-between">
                    <span>xlsx</span>
                    <span>1</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardContent className="p-0">
              <div className="border-b p-4">
                <div className="flex items-center justify-between">
                  <Input
                    placeholder="Search documents..."
                    className="max-w-sm"
                  />
                  <Button>
                    <UploadIcon className="mr-2 h-4 w-4" />
                    Upload Document
                  </Button>
                </div>
              </div>
              <div className="divide-y">
                <div className="flex items-center justify-between p-4">
                  <div className="flex items-center space-x-4">
                    <FolderIcon className="h-6 w-6" />
                    <div>
                      <p className="font-medium">Estate Planning - Brown</p>
                      <p className="text-sm text-muted-foreground">
                        2 documents • 8.7 MB
                      </p>
                    </div>
                  </div>
                  <Badge variant="destructive">Signatures Pending</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="notes">
          <Card>
            <CardHeader>
              <CardTitle>Add New Note</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Type your note here..."
                className="min-h-[200px]"
              />
              <Button className="mt-4">
                <PlusIcon className="mr-2 h-4 w-4" />
                Add Note
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="intake-form">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Intake Form Data</CardTitle>
              <Button
                onClick={() =>
                  window.open(
                    `/api/cases/${params.caseId}/intake-form/pdf`,
                    "_blank"
                  )
                }
              >
                Download PDF
              </Button>
            </CardHeader>
            <CardContent>
              {caseData.caseIntakeFormData ? (
                <div className="grid gap-4">
                  {Object.entries(caseData.caseIntakeFormData).map(
                    ([key, value]) => (
                      <div key={key} className="space-y-1">
                        <h4 className="font-medium">{key}</h4>
                        <p className="text-sm text-muted-foreground">
                          {JSON.stringify(value, null, 2)}
                        </p>
                      </div>
                    )
                  )}
                </div>
              ) : (
                <p>No intake form data available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

interface AddContactDialogProps {
  paramsPromise: Promise<{ caseId: string }>;
}

function AddContactDialog({ paramsPromise }: AddContactDialogProps) {
  const params = use(paramsPromise);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const createContact = useCreateCaseContactMutation(parseInt(params.caseId));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createContact.mutateAsync({ name, email });
      setIsOpen(false);
      setName("");
      setEmail("");
    } catch (error) {
      console.error("Error creating contact:", error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="default">
          <PlusIcon className="mr-2 h-4 w-4" />
          Add Contact
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Contact</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <Button
            type="submit"
            className="w-full"
            disabled={createContact.isPending}
          >
            {createContact.isPending ? "Adding..." : "Add Contact"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AssignLawyerDialog({ caseId }: { caseId: number }) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedLawyerId, setSelectedLawyerId] = useState<string>("");

  const { data: lawyersData, isLoading: loadingLawyers } = useQuery(
    getOrganizationLawyersQuery()
  );
  const assignLawyer = useAssignLawyerToCaseMutation(caseId);

  // Reference to manual refetch case data if needed
  const caseQuery = useQuery(getCaseByIdQuery(caseId));

  const handleAssign = async () => {
    if (!selectedLawyerId) return;

    try {
      await assignLawyer.mutateAsync(parseInt(selectedLawyerId));
      // Optionally force a refetch if the invalidation isn't working
      await caseQuery.refetch();
      setIsOpen(false);
      setSelectedLawyerId("");
    } catch (error) {
      console.error("Error assigning lawyer:", error);
    }
  };

  // Group lawyers by law firm if the data is available in the new format
  const groupedLawyers = lawyersData?.groupedLawyers || [];
  const hasGroupedData = groupedLawyers.length > 0;
  const lawyers = lawyersData?.lawyers || [];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <PlusIcon className="h-4 w-4 mr-2" />
          Assign Lawyer
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign Lawyer to Case</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="lawyer-select">Select Lawyer</Label>
            {loadingLawyers ? (
              <div className="flex items-center justify-center p-4">
                <LoadingSpinner className="h-5 w-5" />
              </div>
            ) : hasGroupedData ? (
              <Select
                value={selectedLawyerId}
                onValueChange={setSelectedLawyerId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a lawyer" />
                </SelectTrigger>
                <SelectContent>
                  {groupedLawyers.map((lawFirmGroup: LawFirmGroup) => (
                    <SelectGroup key={lawFirmGroup.lawFirmId}>
                      <SelectLabel className="font-semibold text-sm">
                        {lawFirmGroup.lawFirmName}
                      </SelectLabel>
                      {lawFirmGroup.lawyers.map((lawyer: Lawyer) => (
                        <SelectItem
                          key={lawyer.lawyerId}
                          value={lawyer.lawyerId.toString()}
                        >
                          {lawyer.user.name} - {lawyer.barNumber}
                        </SelectItem>
                      ))}
                      {/* Only add separator if it's not the last group */}
                      {lawFirmGroup !==
                        groupedLawyers[groupedLawyers.length - 1] && (
                        <SelectSeparator className="my-1" />
                      )}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Select
                value={selectedLawyerId}
                onValueChange={setSelectedLawyerId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a lawyer" />
                </SelectTrigger>
                <SelectContent>
                  {lawyers.map((lawyer: Lawyer) => (
                    <SelectItem
                      key={lawyer.lawyerId}
                      value={lawyer.lawyerId.toString()}
                    >
                      {lawyer.user.name} - {lawyer.barNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <Button
            onClick={handleAssign}
            className="w-full"
            disabled={!selectedLawyerId || assignLawyer.isPending}
          >
            {assignLawyer.isPending ? "Assigning..." : "Assign Lawyer"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
