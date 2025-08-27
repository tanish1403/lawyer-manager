import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { useCreateCaseMutation } from "@/repository/tanstack/cases.query";
import { Textarea } from "@/components/ui/textarea";

const createCaseSchema = z.object({
  caseTitle: z.string().min(1, "Case title is required"),
  caseType: z.string().min(1, "Case type is required"),
  casePriority: z.string().min(1, "Priority is required"),
});

type CreateCaseFormData = z.infer<typeof createCaseSchema>;

interface Client {
  name: string;
  email: string;
  isEditing?: boolean;
}

interface TimelineStage {
  stageName: string;
  stageDescription: string;
  id: string; // For tracking in the UI
}

export function CreateCaseModal() {
  const [open, setOpen] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [timelineStages, setTimelineStages] = useState<TimelineStage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [newClient, setNewClient] = useState<Client | null>(null);
  const [newStage, setNewStage] = useState<TimelineStage | null>(null);

  const createCaseMutation = useCreateCaseMutation();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
    reset,
  } = useForm<CreateCaseFormData>({
    resolver: zodResolver(createCaseSchema),
  });

  const onSubmit = async (data: CreateCaseFormData) => {
    try {
      setIsLoading(true);

      const clientData = clients.map((client) => ({
        name: client.name,
        email: client.email,
      }));

      // Format timeline stages for API
      const formattedStages = timelineStages.map((stage, index) => ({
        stageName: stage.stageName,
        stageDescription: stage.stageDescription,
        timelineItemNumber: index + 1,
        timelineItemStatus: index === 0 ? "current" : "upcoming",
      }));

      await createCaseMutation.mutateAsync({
        caseTitle: data.caseTitle,
        caseType: data.caseType,
        casePriority: data.casePriority,
        clients: clientData,
        timelineStages: formattedStages,
      });

      setOpen(false);
      reset();
      setClients([]);
      setTimelineStages([]);
    } catch (error) {
      console.error("Error creating case:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDoubleClick = (index: number) => {
    setClients(
      clients.map((client, i) =>
        i === index ? { ...client, isEditing: true } : client
      )
    );
  };

  const handleClientUpdate = (
    index: number,
    field: keyof Client,
    value: string
  ) => {
    setClients(
      clients.map((client, i) =>
        i === index ? { ...client, [field]: value } : client
      )
    );
  };

  const handleClientSave = (index: number) => {
    setClients(
      clients.map((client, i) =>
        i === index ? { ...client, isEditing: false } : client
      )
    );
  };

  const handleDeleteClient = (index: number) => {
    setClients(clients.filter((_, i) => i !== index));
  };

  const isValidEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleAddNewClient = () => {
    if (newClient?.email && newClient?.name) {
      if (!isValidEmail(newClient.email)) {
        return;
      }

      // Check if email already exists
      if (clients.some((client) => client.email === newClient.email)) {
        return;
      }

      setClients((prev) => [...prev, { ...newClient, isEditing: false }]);
      setNewClient(null);
    }
  };

  const handleAddNewStage = () => {
    if (newStage?.stageName) {
      setTimelineStages((prev) => [
        ...prev,
        { ...newStage, id: Date.now().toString() },
      ]);
      setNewStage(null);
    }
  };

  const handleDeleteStage = (id: string) => {
    setTimelineStages(timelineStages.filter((stage) => stage.id !== id));
  };

  const handleMoveStageUp = (index: number) => {
    if (index === 0) return;
    const newStages = [...timelineStages];
    [newStages[index - 1], newStages[index]] = [
      newStages[index],
      newStages[index - 1],
    ];
    setTimelineStages(newStages);
  };

  const handleMoveStageDown = (index: number) => {
    if (index === timelineStages.length - 1) return;
    const newStages = [...timelineStages];
    [newStages[index], newStages[index + 1]] = [
      newStages[index + 1],
      newStages[index],
    ];
    setTimelineStages(newStages);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4" /> Create New Case
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Case</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Case Title
              </label>
              <Input
                {...register("caseTitle")}
                placeholder="Enter case title"
                className={errors.caseTitle ? "border-red-500" : ""}
              />
              {errors.caseTitle && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.caseTitle.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Case Type
              </label>
              <Select
                onValueChange={(value) => setValue("caseType", value)}
                defaultValue=""
              >
                <SelectTrigger
                  className={errors.caseType ? "border-red-500" : ""}
                >
                  <SelectValue placeholder="Select case type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Civil">Civil</SelectItem>
                  <SelectItem value="Criminal">Criminal</SelectItem>
                  <SelectItem value="Family">Family</SelectItem>
                  <SelectItem value="Immigration">Immigration</SelectItem>
                  <SelectItem value="Corporate">Corporate</SelectItem>
                  <SelectItem value="Real Estate">Real Estate</SelectItem>
                  <SelectItem value="Intellectual Property">
                    Intellectual Property
                  </SelectItem>
                  <SelectItem value="Tax">Tax</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
              {errors.caseType && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.caseType.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Priority</label>
              <Select
                onValueChange={(value) => setValue("casePriority", value)}
                defaultValue=""
              >
                <SelectTrigger
                  className={errors.casePriority ? "border-red-500" : ""}
                >
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                </SelectContent>
              </Select>
              {errors.casePriority && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.casePriority.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">Clients</label>
              <div className="space-y-2">
                {clients.map((client, index) => (
                  <div key={index}>
                    {client.isEditing ? (
                      <div className="flex gap-2">
                        <Input
                          value={client.name}
                          onChange={(e) =>
                            handleClientUpdate(index, "name", e.target.value)
                          }
                          placeholder="Name"
                          className="flex-1"
                        />
                        <Input
                          value={client.email}
                          onChange={(e) =>
                            handleClientUpdate(index, "email", e.target.value)
                          }
                          type="email"
                          placeholder="Email"
                          className="flex-1"
                        />
                        <Button
                          size="sm"
                          onClick={() => handleClientSave(index)}
                        >
                          Save
                        </Button>
                      </div>
                    ) : (
                      <div className="p-2 border rounded hover:bg-gray-50 cursor-pointer flex justify-between items-center">
                        <div onDoubleClick={() => handleDoubleClick(index)}>
                          <p>
                            {client.name || "Unnamed"} (
                            {client.email || "No email"})
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteClient(index)}
                          className="h-8 w-8 p-0"
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
                {newClient && (
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2 flex-1">
                      <Input
                        value={newClient.name}
                        onChange={(e) =>
                          setNewClient({ ...newClient, name: e.target.value })
                        }
                        placeholder="Name"
                        className="flex-1"
                        required
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            e.stopPropagation();
                            handleAddNewClient();
                          }
                        }}
                      />
                      <div className="flex-1">
                        <Input
                          value={newClient.email}
                          onChange={(e) =>
                            setNewClient({
                              ...newClient,
                              email: e.target.value,
                            })
                          }
                          type="email"
                          placeholder="Email"
                          className={`w-full ${
                            !isValidEmail(newClient.email) && newClient.email
                              ? "border-red-500"
                              : ""
                          }`}
                          required
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              e.stopPropagation();
                              handleAddNewClient();
                            }
                          }}
                        />
                        {newClient.email && !isValidEmail(newClient.email) && (
                          <p className="text-red-500 text-sm mt-1">
                            Please enter a valid email address
                          </p>
                        )}
                        {newClient.email &&
                          isValidEmail(newClient.email) &&
                          clients.some(
                            (client) => client.email === newClient.email
                          ) && (
                            <p className="text-red-500 text-sm mt-1">
                              This email is already in use
                            </p>
                          )}
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleAddNewClient}
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (!newClient) {
                      setNewClient({ name: "", email: "" });
                    }
                  }}
                >
                  Add Client +
                </Button>
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t">
              <label className="block text-sm font-medium">
                Timeline Stages
              </label>
              <p className="text-sm text-muted-foreground mb-2">
                Define the stages this case will go through. These stages cannot
                be removed later.
              </p>

              <div className="space-y-2">
                {timelineStages.map((stage, index) => (
                  <div
                    key={stage.id}
                    className="p-3 border rounded bg-muted/30"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="font-medium">
                        {index + 1}. {stage.stageName}
                      </div>
                      <div className="flex space-x-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleMoveStageUp(index)}
                          disabled={index === 0}
                          className="h-8 w-8 p-0"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleMoveStageDown(index)}
                          disabled={index === timelineStages.length - 1}
                          className="h-8 w-8 p-0"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteStage(stage.id)}
                          className="h-8 w-8 p-0"
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                    {stage.stageDescription && (
                      <p className="text-sm text-muted-foreground">
                        {stage.stageDescription}
                      </p>
                    )}
                  </div>
                ))}

                {newStage && (
                  <div className="space-y-2 p-3 border rounded">
                    <Input
                      value={newStage.stageName}
                      onChange={(e) =>
                        setNewStage({ ...newStage, stageName: e.target.value })
                      }
                      placeholder="Stage Name"
                      className="w-full mb-2"
                    />
                    <Textarea
                      value={newStage.stageDescription}
                      onChange={(e) =>
                        setNewStage({
                          ...newStage,
                          stageDescription: e.target.value,
                        })
                      }
                      placeholder="Stage Description (optional)"
                      className="w-full"
                    />
                    <div className="flex justify-end gap-2 mt-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setNewStage(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleAddNewStage}
                        disabled={!newStage.stageName}
                      >
                        Add Stage
                      </Button>
                    </div>
                  </div>
                )}

                {!newStage && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setNewStage({
                        stageName: "",
                        stageDescription: "",
                        id: "new",
                      });
                    }}
                  >
                    Add Timeline Stage +
                  </Button>
                )}
              </div>

              {timelineStages.length === 0 && !newStage && (
                <p className="text-sm text-amber-600 mt-2">
                  No timeline stages defined. We recommend adding at least one
                  stage.
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Creating..." : "Create Case"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
