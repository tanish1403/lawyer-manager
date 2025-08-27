import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface IntakeFormDialogProps {
  caseId: string;
}

interface Client {
  clientId: number;
  name: string;
  email: string;
}

interface Template {
  templateId: number;
  name: string;
}

export function IntakeFormDialog({ caseId }: IntakeFormDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<string>();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>();
  const [isSending, setIsSending] = useState(false);
  const router = useRouter();

  const { data: clientsData } = useQuery({
    queryKey: ["case-clients", caseId],
    queryFn: async () => {
      const response = await fetch(`/api/cases/${caseId}/clients`);
      if (!response.ok) throw new Error("Failed to fetch clients");
      return response.json();
    },
  });

  const { data: templatesData } = useQuery({
    queryKey: ["form-templates"],
    queryFn: async () => {
      const response = await fetch("/api/form-templates");
      if (!response.ok) throw new Error("Failed to fetch templates");
      return response.json();
    },
  });

  const handleSendIntakeForm = async () => {
    if (!selectedClientId || !selectedTemplateId) {
      toast.error("Please select both client and template");
      return;
    }

    try {
      setIsSending(true);
      const response = await fetch(`/api/cases/${caseId}/send-intake-form`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: parseInt(selectedClientId),
          templateId: parseInt(selectedTemplateId),
        }),
      });

      if (!response.ok) throw new Error("Failed to send intake form");

      toast.success("Intake form sent successfully");
      setIsOpen(false);
    } catch (err) {
      console.error(err);
      toast.error("Failed to send intake form");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Send Intake Form</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send Intake Form</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Select Client</label>
            <Select
              value={selectedClientId}
              onValueChange={setSelectedClientId}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a client" />
              </SelectTrigger>
              <SelectContent>
                {clientsData?.clients.map((client: Client) => (
                  <SelectItem
                    key={client.clientId}
                    value={client.clientId.toString()}
                  >
                    {client.name} ({client.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Select Template</label>
            <Select
              value={selectedTemplateId}
              onValueChange={setSelectedTemplateId}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a template" />
              </SelectTrigger>
              <SelectContent>
                {templatesData?.map((template: Template) => (
                  <SelectItem
                    key={template.templateId}
                    value={template.templateId.toString()}
                  >
                    {template.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={() => router.push("/dashboard/settings/form-templates")}
            >
              Create Custom Template
            </Button>
            <Button
              onClick={handleSendIntakeForm}
              disabled={!selectedClientId || !selectedTemplateId || isSending}
            >
              {isSending ? "Sending..." : "Send Form"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
