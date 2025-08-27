"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getTaskByIdQuery } from "@/repository/tanstack/tasks.query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Badge } from "@/components/ui/badge";
import {
  ChevronLeft,
  Calendar,
  Clock,
  User,
  Briefcase,
  CheckCircle,
  CheckSquare,
  Square,
  UserCircle,
  MessageSquare,
} from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateTaskMutation } from "@/repository/tanstack/tasks.query";

export default function TaskDetailsPage() {
  const router = useRouter();
  const params = useParams<{ taskId: string }>();
  const queryClient = useQueryClient();
  const taskId = parseInt(params.taskId);

  const [notes, setNotes] = useState<string>("");
  const [isEditingNotes, setIsEditingNotes] = useState(false);

  const { data: task, isLoading } = useQuery(getTaskByIdQuery(taskId));
  const updateTaskMutation = useUpdateTaskMutation(taskId);

  // Initialize notes state with task notes when data is loaded
  useEffect(() => {
    if (task?.notes) {
      setNotes(task.notes);
    }
  }, [task?.notes]);

  // Function to save notes
  const handleSaveNotes = () => {
    updateTaskMutation.mutate(
      { notes },
      {
        onSuccess: () => {
          setIsEditingNotes(false);
          queryClient.invalidateQueries({ queryKey: ["task", taskId] });
        },
      }
    );
  };

  // Function to format the due date
  const formatDueDate = (date: string | null) => {
    if (!date) return "No due date";
    return new Date(date).toLocaleDateString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // Function to get the status badge color
  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case "open":
        return "bg-blue-100 text-blue-800";
      case "in-progress":
        return "bg-yellow-100 text-yellow-800";
      case "pending":
        return "bg-gray-100 text-gray-800";
      case "on-hold":
        return "bg-purple-100 text-purple-800";
      case "completed":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Function to get the priority badge color
  const getPriorityBadge = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case "high":
        return "bg-red-100 text-red-800";
      case "medium":
        return "bg-orange-100 text-orange-800";
      case "low":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner className="h-8 w-8" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <h1 className="text-2xl">Task not found</h1>
        <Button onClick={() => router.push("/dashboard/tasks")}>
          Return to Tasks
        </Button>
      </div>
    );
  }

  // Sort subtasks by taskOrder to ensure correct sequence
  const sortedSubtasks = task.subtasks
    ? [...task.subtasks].sort((a, b) => a.taskOrder - b.taskOrder)
    : [];

  return (
    <div className="min-h-screen bg-background">
      <main className="p-6">
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => router.push("/dashboard/tasks")}
            className="mb-4"
          >
            <ChevronLeft className="mr-2 h-4 w-4" />
            Back to Tasks
          </Button>

          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">{task.taskName}</h1>
              <div className="flex items-center gap-2 mt-2">
                <Badge className={getStatusBadge(task.taskStatus || "open")}>
                  {task.taskStatus || "Open"}
                </Badge>
                <Badge
                  className={getPriorityBadge(task.taskPriority || "medium")}
                >
                  {task.taskPriority || "Medium"} Priority
                </Badge>
                {sortedSubtasks.length > 0 && (
                  <Badge variant="outline">
                    {
                      sortedSubtasks.filter(
                        (st) => st.taskStatus === "completed"
                      ).length
                    }
                    /{sortedSubtasks.length} Subtasks
                  </Badge>
                )}
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() =>
                router.push(`/dashboard/tasks?edit=${task.taskId}`)
              }
            >
              Edit Task
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main task details */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Task Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-1">
                  Description
                </h3>
                <p className="text-base">
                  {task.taskDesc || "No description provided"}
                </p>
              </div>

              {/* Task Notes Section */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-sm font-medium text-muted-foreground">
                    Notes
                  </h3>
                  {isEditingNotes ? (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setNotes(task.notes || "");
                          setIsEditingNotes(false);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleSaveNotes}
                        disabled={updateTaskMutation.isPending}
                      >
                        Save
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsEditingNotes(true)}
                    >
                      Edit Notes
                    </Button>
                  )}
                </div>

                {isEditingNotes ? (
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add notes about this task..."
                    className="min-h-[100px]"
                  />
                ) : (
                  <div className="border rounded-md p-3 bg-gray-50">
                    {task.notes ? (
                      <p className="whitespace-pre-wrap">{task.notes}</p>
                    ) : (
                      <p className="text-muted-foreground italic">
                        No notes added yet
                      </p>
                    )}
                  </div>
                )}
              </div>

              {task.case && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-1">
                    Linked Case
                  </h3>
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-muted-foreground" />
                    <a
                      href={`/dashboard/cases/${task.case.caseId}`}
                      className="text-primary hover:underline"
                    >
                      {task.case.caseTitle}
                    </a>
                  </div>
                </div>
              )}

              {task.timelineItem && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-1">
                    Case Stage
                  </h3>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-muted-foreground" />
                    <span>{task.timelineItem.stageName}</span>
                  </div>
                </div>
              )}

              {task.parentTask && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-1">
                    Parent Task
                  </h3>
                  <div className="flex items-center gap-2">
                    <CheckSquare className="h-4 w-4 text-muted-foreground" />
                    <a
                      href={`/dashboard/tasks/${task.parentTask.taskId}`}
                      className="text-primary hover:underline"
                    >
                      {task.parentTask.taskName}
                    </a>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Task metadata */}
          <Card>
            <CardHeader>
              <CardTitle>Task Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-1">
                  Due Date
                </h3>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>{formatDueDate(task.taskDueDate)}</span>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-1">
                  Created
                </h3>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span>{new Date(task.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              {/* Created By Information */}
              {task.creator && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-1">
                    Created By
                  </h3>
                  <div className="flex items-center gap-2">
                    {task.creator.image ? (
                      <Image
                        src={task.creator.image}
                        alt={task.creator.name || "User"}
                        className="w-6 h-6 rounded-full"
                        width={24}
                        height={24}
                      />
                    ) : (
                      <UserCircle className="h-6 w-6 text-muted-foreground" />
                    )}
                    <span>{task.creator.name || "Unknown User"}</span>
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-1">
                  Assigned To
                </h3>
                {task.assignee?.user ? (
                  <div className="flex items-center gap-2">
                    {task.assignee.user.image ? (
                      <Image
                        src={task.assignee.user.image}
                        alt={task.assignee.user.name || "User"}
                        className="w-6 h-6 rounded-full"
                        width={24}
                        height={24}
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs text-primary font-medium">
                        {(task.assignee.user.name || "U")[0]}
                      </div>
                    )}
                    <span>{task.assignee.user.name}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Unassigned</span>
                  </div>
                )}
              </div>

              {task.assignee?.lawFirm && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-1">
                    Organization
                  </h3>
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-muted-foreground" />
                    <span>{task.assignee.lawFirm.name}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Subtasks Section - Only display if there are subtasks */}
          {sortedSubtasks.length > 0 && (
            <Card className="md:col-span-3">
              <CardHeader>
                <CardTitle>Subtasks</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {sortedSubtasks.map((subtask, index) => (
                    <div
                      key={subtask.taskId}
                      className={cn(
                        "p-4 border rounded-lg transition-colors",
                        subtask.taskStatus === "completed"
                          ? "bg-green-50 border-green-100"
                          : subtask.taskStatus === "in-progress"
                          ? "bg-yellow-50 border-yellow-100"
                          : "bg-gray-50 border-gray-100"
                      )}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div className="mt-1">
                            {subtask.taskStatus === "completed" ? (
                              <CheckSquare className="h-5 w-5 text-green-600" />
                            ) : subtask.taskStatus === "in-progress" ? (
                              <Clock className="h-5 w-5 text-yellow-600" />
                            ) : (
                              <Square className="h-5 w-5 text-gray-400" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-medium">
                                <a
                                  href={`/dashboard/tasks/${subtask.taskId}`}
                                  className="hover:underline"
                                >
                                  {subtask.taskName}
                                </a>
                              </h3>
                              <Badge
                                className={getStatusBadge(
                                  subtask.taskStatus || "pending"
                                )}
                              >
                                {subtask.taskStatus}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                Step {index + 1}/{sortedSubtasks.length}
                              </span>
                            </div>
                            {subtask.taskDesc && (
                              <p className="text-sm text-muted-foreground mt-1">
                                {subtask.taskDesc}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          {subtask.taskDueDate && (
                            <div className="flex items-center text-sm text-muted-foreground">
                              <Calendar className="h-3 w-3 mr-1" />
                              {new Date(
                                subtask.taskDueDate
                              ).toLocaleDateString()}
                            </div>
                          )}
                          {subtask.assignee?.user && (
                            <div className="flex items-center gap-1">
                              {subtask.assignee.user.image ? (
                                <Image
                                  src={subtask.assignee.user.image}
                                  alt={subtask.assignee.user.name || "User"}
                                  className="w-5 h-5 rounded-full"
                                  width={20}
                                  height={20}
                                />
                              ) : (
                                <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-xs text-primary font-medium">
                                  {(subtask.assignee.user.name || "U")[0]}
                                </div>
                              )}
                              <span className="text-xs">
                                {subtask.assignee.user.name}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Notes Section */}
          <Card className="mt-6">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle>Notes</CardTitle>
              {isEditingNotes ? (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setNotes(task.notes || "");
                      setIsEditingNotes(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSaveNotes}
                    disabled={updateTaskMutation.isPending}
                  >
                    Save
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditingNotes(true)}
                >
                  Edit Notes
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {isEditingNotes ? (
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add notes about this task..."
                  className="min-h-[150px]"
                />
              ) : (
                <div className="p-4 border rounded-lg bg-gray-50">
                  {task.notes ? (
                    <div className="flex items-start gap-3">
                      <MessageSquare className="h-5 w-5 text-muted-foreground mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm whitespace-pre-wrap">
                          {task.notes}
                        </p>
                        <div className="flex justify-between items-center mt-2">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            {task.creator?.image ? (
                              <Image
                                src={task.creator.image}
                                alt={task.creator.name || "User"}
                                className="w-5 h-5 rounded-full"
                                width={20}
                                height={20}
                              />
                            ) : (
                              <UserCircle className="h-5 w-5" />
                            )}
                            <span>
                              Added by {task.creator?.name || "Unknown"}
                            </span>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {new Date(task.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-center italic py-4">
                      No notes have been added to this task yet.
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
