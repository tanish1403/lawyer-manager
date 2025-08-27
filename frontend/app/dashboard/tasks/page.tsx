"use client";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import {
  Clock,
  AlertCircle,
  CalendarDays,
  UserX,
  PauseCircle,
  Plus,
  Info as InfoIcon,
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
  getAllCasesQuery,
  getCaseTimelineItemsQuery,
  useCreateTaskMutation,
  getTasksQuery,
  useUpdateTaskMutation,
} from "@/repository/tanstack/tasks.query";
import { getOrganizationLawyersQuery } from "@/repository/tanstack/cases.query";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-bar";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Search, X, Filter, ArrowUpDown } from "lucide-react";

export default function TasksPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [noteValue, setNoteValue] = useState("");
  const [selectedCaseId, setSelectedCaseId] = useState<number | null>(null);
  const [selectedTimelineItemId, setSelectedTimelineItemId] = useState<
    number | null
  >(null);
  const [selectedLawyerId, setSelectedLawyerId] = useState<string | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskStatus, setTaskStatus] = useState("open");
  const [taskPriority, setTaskPriority] = useState("high");
  const router = useRouter();
  const [editingTask, setEditingTask] = useState<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [subtasks, setSubtasks] = useState<
    Array<{
      taskName: string;
      taskDesc: string;
      taskDueDate?: Date;
      taskPriority: string;
      taskAssignee?: string | null;
      taskStatus: string;
      taskOrder: number;
    }>
  >([]);
  const [hasSubtasks, setHasSubtasks] = useState(false);
  const [filters, setFilters] = useState({
    searchTerm: "",
    status: [] as string[],
    priority: [] as string[],
    caseId: [] as number[],
    assignee: [] as string[],
  });

  const [sorting, setSorting] = useState({
    column: "dueDate",
    direction: "asc" as "asc" | "desc",
  });

  // Fetch cases grouped by law firm
  const { data: casesData, isLoading: loadingCases } = useQuery(
    getAllCasesQuery()
  );

  // Fetch timeline items for the selected case
  const { data: timelineData, isLoading: loadingTimeline } = useQuery(
    getCaseTimelineItemsQuery(selectedCaseId)
  );

  // Fetch lawyers grouped by law firm
  const { data: lawyersData, isLoading: loadingLawyers } = useQuery(
    getOrganizationLawyersQuery()
  );

  // Create task mutation
  const createTask = useCreateTaskMutation();

  // Add this new query to fetch tasks
  const { data: tasks = [], isLoading: loadingTasks } = useQuery(
    getTasksQuery()
  );

  // Task update mutation
  const updateTask = useUpdateTaskMutation(editingTask?.taskId);

  // Reset timeline item selection when case changes
  useEffect(() => {
    setSelectedTimelineItemId(null);
  }, [selectedCaseId]);

  // In your useEffect, detect subtasks presence
  useEffect(() => {
    setHasSubtasks(subtasks.length > 0);
  }, [subtasks]);

  const formatDate = (date: Date) => {
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const addSubtask = () => {
    setSubtasks((prev) => [
      ...prev,
      {
        taskName: "",
        taskDesc: "",
        taskDueDate: undefined,
        taskPriority: "high",
        taskAssignee: null,
        taskStatus: prev.length === 0 ? "in-progress" : "pending",
        taskOrder: prev.length,
      },
    ]);
  };

  const removeSubtask = (index: number) => {
    setSubtasks(subtasks.filter((_, i) => i !== index));
  };

  const updateSubtask = (index: number, field: string, value: any) => {
    const updatedSubtasks = [...subtasks];
    updatedSubtasks[index] = { ...updatedSubtasks[index], [field]: value };
    setSubtasks(updatedSubtasks);
  };

  const handleCreateTask = async () => {
    if (!taskTitle) return;

    try {
      await createTask.mutateAsync({
        taskName: taskTitle,
        taskDesc: taskDescription,
        taskDueDate: date ? date.toISOString() : undefined,
        taskPriority: taskPriority,
        caseId: selectedCaseId || undefined,
        timelineItemId: selectedTimelineItemId || undefined,
        taskAssignee: selectedLawyerId || undefined,
        taskStatus: taskStatus,
        notes: noteValue || undefined,
        subtasks:
          subtasks.length > 0
            ? subtasks.map((subtask, index) => ({
                ...subtask,
                taskDueDate: subtask.taskDueDate
                  ? subtask.taskDueDate.toISOString()
                  : undefined,
                taskAssignee: subtask.taskAssignee || undefined,
                taskOrder: index, // Ensure correct ordering
              }))
            : undefined,
      });

      // Reset form
      setTaskTitle("");
      setTaskDescription("");
      setDate(undefined);
      setSelectedCaseId(null);
      setSelectedTimelineItemId(null);
      setSelectedLawyerId(null);
      setTaskPriority("high");
      setTaskStatus("open");
      setNoteValue("");
      setSubtasks([]);
      setIsDialogOpen(false);
    } catch (error) {
      console.error("Error creating task:", error);
    }
  };

  // Add a function to format the due date
  const formatDueDate = (date: string | null) => {
    if (!date) return "—";
    return new Date(date).toLocaleDateString();
  };

  // Add a function to get the status badge color
  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case "open":
        return "bg-blue-100 text-blue-800";
      case "in-progress":
        return "bg-yellow-100 text-yellow-800";
      case "on-hold":
        return "bg-purple-100 text-purple-800";
      case "completed":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Add a function to get the priority badge color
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

  const openEditModal = (task: any) => {
    setEditingTask(task);
    setTaskTitle(task.taskName);
    setTaskDescription(task.taskDesc || "");
    setTaskStatus(task.taskStatus || "open");
    setTaskPriority(task.taskPriority || "high");
    setSelectedCaseId(task.caseId || null);
    setSelectedTimelineItemId(task.timelineItemId || null);
    setSelectedLawyerId(task.taskAssignee || null);
    setDate(task.taskDueDate ? new Date(task.taskDueDate) : undefined);
    setHasSubtasks(task.subtasks?.length > 0);
    setIsEditDialogOpen(true);
  };

  const handleUpdateTask = async () => {
    if (!taskTitle || !editingTask) return;

    try {
      await updateTask.mutateAsync({
        taskName: taskTitle,
        taskDesc: taskDescription,
        taskDueDate: date ? date.toISOString() : undefined,
        taskPriority: taskPriority,
        caseId: selectedCaseId || undefined,
        timelineItemId: selectedTimelineItemId || undefined,
        taskAssignee:
          editingTask.subtasks?.length > 0 ? undefined : selectedLawyerId,
        taskStatus: taskStatus,
      });

      // Reset form and close dialog
      setIsEditDialogOpen(false);
    } catch (error) {
      console.error("Error updating task:", error);
    }
  };

  useEffect(() => {
    // Check if there's an edit parameter in the URL
    const params = new URLSearchParams(window.location.search);
    const editTaskId = params.get("edit");

    if (editTaskId) {
      // Find the task to edit
      const taskToEdit = tasks.find(
        (task: any) => task.taskId.toString() === editTaskId
      );
      if (taskToEdit) {
        openEditModal(taskToEdit);
        // Clean up the URL
        router.replace("/dashboard/tasks");
      }
    }
  }, [tasks, router]);

  // Filter update functions
  const updateFilter = (filterType: string, value: any) => {
    setFilters((prev) => {
      const currentValues = prev[filterType as keyof typeof prev] as any[];
      if (currentValues.includes(value)) {
        return {
          ...prev,
          [filterType]: currentValues.filter((v) => v !== value),
        };
      } else {
        return {
          ...prev,
          [filterType]: [...currentValues, value],
        };
      }
    });
  };

  const clearFilters = () => {
    setFilters({
      searchTerm: "",
      status: [],
      priority: [],
      caseId: [],
      assignee: [],
    });
  };

  const toggleSort = (column: string) => {
    setSorting((prev) => ({
      column,
      direction:
        prev.column === column && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  // Apply filters and sorting to tasks
  const filteredAndSortedTasks = useMemo(() => {
    if (!tasks || !tasks.length) return [];

    // First apply filters
    let filtered = [...tasks];

    // Search term filter
    if (filters.searchTerm) {
      const search = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(
        (task) =>
          task.taskName?.toLowerCase().includes(search) ||
          task.taskDesc?.toLowerCase().includes(search) ||
          task.case?.caseTitle?.toLowerCase().includes(search)
      );
    }

    // Status filter
    if (filters.status.length > 0) {
      filtered = filtered.filter((task) =>
        filters.status.includes(task.taskStatus)
      );
    }

    // Priority filter
    if (filters.priority.length > 0) {
      filtered = filtered.filter((task) =>
        filters.priority.includes(task.taskPriority)
      );
    }

    // Case filter
    if (filters.caseId.length > 0) {
      filtered = filtered.filter(
        (task) => task.case && filters.caseId.includes(task.case.caseId)
      );
    }

    // Assignee filter
    if (filters.assignee.length > 0) {
      filtered = filtered.filter(
        (task) =>
          task.assignee?.user?.name &&
          filters.assignee.includes(task.assignee.user.name)
      );
    }

    // Then apply sorting
    return filtered.sort((a, b) => {
      const direction = sorting.direction === "asc" ? 1 : -1;

      switch (sorting.column) {
        case "title":
          return (a.taskName || "").localeCompare(b.taskName || "") * direction;
        case "status":
          return (
            (a.taskStatus || "").localeCompare(b.taskStatus || "") * direction
          );
        case "priority":
          return (
            (a.taskPriority || "").localeCompare(b.taskPriority || "") *
            direction
          );
        case "dueDate":
          // Handle null/undefined dates
          if (!a.taskDueDate && !b.taskDueDate) return 0;
          if (!a.taskDueDate) return 1 * direction;
          if (!b.taskDueDate) return -1 * direction;
          return (
            (new Date(a.taskDueDate).getTime() -
              new Date(b.taskDueDate).getTime()) *
            direction
          );
        case "assignee":
          return (
            (a.assignee?.user?.name || "").localeCompare(
              b.assignee?.user?.name || ""
            ) * direction
          );
        case "organization":
          return (
            (a.assignee?.lawFirm?.name || "").localeCompare(
              b.assignee?.lawFirm?.name || ""
            ) * direction
          );
        case "case":
          return (
            (a.case?.caseTitle || "").localeCompare(b.case?.caseTitle || "") *
            direction
          );
        default:
          return 0;
      }
    });
  }, [tasks, filters, sorting]);

  // Get unique values for filter dropdowns
  const getUniqueValues = (tasks: any[], field: string, subfield?: string) => {
    if (!tasks || !tasks.length) return [];

    const values = tasks.map((task) => {
      if (subfield) {
        return task[field]?.[subfield];
      }
      return task[field];
    });

    return [...new Set(values.filter(Boolean))];
  };

  const uniqueStatuses = getUniqueValues(tasks, "taskStatus") as string[];
  const uniquePriorities = getUniqueValues(tasks, "taskPriority") as string[];
  const uniqueCases = tasks
    ? tasks
        .filter((t: any) => t.case)
        .map((t: any) => ({ id: t.case.caseId, title: t.case.caseTitle }))
        .filter(
          (v: any, i: number, a: any[]) =>
            a.findIndex((t: any) => t.id === v.id) === i
        )
    : [];
  const uniqueAssignees = tasks
    ? tasks
        .filter((t: any) => t.assignee?.user?.name)
        .map((t: any) => t.assignee.user.name)
        .filter((v: string, i: number, a: string[]) => a.indexOf(v) === i)
    : [];

  return (
    <div className="min-h-screen bg-background w-full">
      {/* Main Content */}
      <main className="p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Task Management</h2>
            <p className="text-muted-foreground">
              Manage and track all your tasks in detail
            </p>
          </div>
          <div className="flex gap-2">
            <Button className="gap-1" onClick={() => setIsDialogOpen(true)}>
              <Plus className="h-4 w-4" /> Create New Task
            </Button>
          </div>
        </div>

        {/* Filters and Search Section */}
        <div className="mb-6 flex flex-wrap gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tasks..."
              className="pl-8"
              value={filters.searchTerm}
              onChange={(e) =>
                setFilters({ ...filters, searchTerm: e.target.value })
              }
            />
            {filters.searchTerm && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full"
                onClick={() => setFilters({ ...filters, searchTerm: "" })}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* Status Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex gap-1">
                <Filter className="h-4 w-4" />
                Status
                {filters.status.length > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {filters.status.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
              <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {[
                "open",
                "in-progress",
                "pending",
                "on-hold",
                "completed",
                ...uniqueStatuses,
              ]
                .filter((value, index, self) => self.indexOf(value) === index)
                .map((status) => (
                  <DropdownMenuCheckboxItem
                    key={status}
                    checked={filters.status.includes(status)}
                    onCheckedChange={() => updateFilter("status", status)}
                  >
                    <span
                      className={cn(
                        "mr-2 h-2 w-2 rounded-full inline-block",
                        status === "open" && "bg-blue-500",
                        status === "in-progress" && "bg-yellow-500",
                        status === "pending" && "bg-gray-500",
                        status === "on-hold" && "bg-purple-500",
                        status === "completed" && "bg-green-500"
                      )}
                    />
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Priority Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex gap-1">
                <Filter className="h-4 w-4" />
                Priority
                {filters.priority.length > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {filters.priority.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
              <DropdownMenuLabel>Filter by Priority</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {["high", "medium", "low", ...uniquePriorities]
                .filter((value, index, self) => self.indexOf(value) === index)
                .map((priority) => (
                  <DropdownMenuCheckboxItem
                    key={priority}
                    checked={filters.priority.includes(priority)}
                    onCheckedChange={() => updateFilter("priority", priority)}
                  >
                    <span
                      className={cn(
                        "mr-2 h-2 w-2 rounded-full inline-block",
                        priority === "high" && "bg-red-500",
                        priority === "medium" && "bg-orange-500",
                        priority === "low" && "bg-green-500"
                      )}
                    />
                    {priority.charAt(0).toUpperCase() + priority.slice(1)}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Case Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex gap-1">
                <Filter className="h-4 w-4" />
                Case
                {filters.caseId.length > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {filters.caseId.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-72">
              <DropdownMenuLabel>Filter by Case</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="max-h-80 overflow-y-auto">
                {uniqueCases.map((caseItem: any) => (
                  <DropdownMenuCheckboxItem
                    key={caseItem.id}
                    checked={filters.caseId.includes(caseItem.id)}
                    onCheckedChange={() => updateFilter("caseId", caseItem.id)}
                  >
                    {caseItem.title}
                  </DropdownMenuCheckboxItem>
                ))}
                {uniqueCases.length === 0 && (
                  <div className="px-2 py-1.5 text-sm text-muted-foreground">
                    No cases found
                  </div>
                )}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Assignee Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex gap-1">
                <Filter className="h-4 w-4" />
                Assignee
                {filters.assignee.length > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {filters.assignee.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
              <DropdownMenuLabel>Filter by Assignee</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {uniqueAssignees.length > 0 ? (
                uniqueAssignees.map((name: any) => (
                  <DropdownMenuCheckboxItem
                    key={name}
                    checked={filters.assignee.includes(name)}
                    onCheckedChange={() => updateFilter("assignee", name)}
                  >
                    {name}
                  </DropdownMenuCheckboxItem>
                ))
              ) : (
                <div className="px-2 py-1.5 text-sm text-muted-foreground">
                  No assignees found
                </div>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Clear Filters Button */}
          {Object.values(filters).some((f) =>
            Array.isArray(f) ? f.length > 0 : f !== ""
          ) && (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Clear Filters
            </Button>
          )}
        </div>

        {/* Task Creation Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-md md:max-w-lg">
            <DialogHeader>
              <DialogTitle>Task Details</DialogTitle>
            </DialogHeader>
            <ScrollArea>
              <div className="space-y-4">
                {/* Title */}
                <div>
                  <p className="text-sm font-medium mb-2">Title</p>
                  <Input
                    placeholder="Enter task title"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                  />
                </div>

                {/* Description */}
                <div>
                  <p className="text-sm font-medium mb-2">Description</p>
                  <Textarea
                    placeholder="Enter task description"
                    rows={3}
                    value={taskDescription}
                    onChange={(e) => setTaskDescription(e.target.value)}
                  />
                </div>

                {/* Status and Priority */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium mb-2">Status</p>
                    <Select value={taskStatus} onValueChange={setTaskStatus}>
                      <SelectTrigger>
                        <SelectValue placeholder="Open" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="in-progress">In Progress</SelectItem>
                        <SelectItem value="on-hold">On Hold</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2">Priority</p>
                    <Select
                      value={taskPriority}
                      onValueChange={setTaskPriority}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="High" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Linked Case */}
                <div>
                  <p className="text-sm font-medium mb-2">Linked Case</p>
                  {loadingCases ? (
                    <div className="flex items-center justify-center p-2">
                      <LoadingSpinner className="h-5 w-5" />
                    </div>
                  ) : (
                    <Select
                      value={selectedCaseId?.toString() || undefined}
                      onValueChange={(value) =>
                        setSelectedCaseId(parseInt(value))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a case" />
                      </SelectTrigger>
                      <SelectContent>
                        {casesData?.groupedCases?.length > 0 ? (
                          casesData?.groupedCases?.map((lawFirmGroup: any) => (
                            <SelectGroup key={lawFirmGroup.lawFirmId}>
                              <SelectLabel>
                                {lawFirmGroup.lawFirmName}
                              </SelectLabel>
                              {lawFirmGroup.cases.map((caseItem: any) => (
                                <SelectItem
                                  key={caseItem.caseId}
                                  value={caseItem.caseId.toString()}
                                >
                                  {caseItem.caseTitle}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          ))
                        ) : (
                          <SelectItem value="no-cases" disabled>
                            No cases available
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                {/* Case Stage */}
                <div>
                  <p className="text-sm font-medium mb-2">Case Stage</p>
                  {loadingTimeline || !selectedCaseId ? (
                    <Select disabled>
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            selectedCaseId
                              ? "Loading stages..."
                              : "Select a case first"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="loading-stages">
                          Loading...
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <Select
                      value={selectedTimelineItemId?.toString() || undefined}
                      onValueChange={(value) =>
                        setSelectedTimelineItemId(parseInt(value))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select stage" />
                      </SelectTrigger>
                      <SelectContent>
                        {timelineData?.timelineItems?.length > 0 ? (
                          timelineData?.timelineItems?.map((item: any) => (
                            <SelectItem
                              key={item.timelineItemId}
                              value={item.timelineItemId.toString()}
                            >
                              {item.stageName}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="no-stages" disabled>
                            No stages available for this case
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                {/* Assigned To */}
                <div>
                  <p className="text-sm font-medium mb-2">
                    Assigned To
                    {hasSubtasks && (
                      <span className="text-xs text-muted-foreground ml-2">
                        (Determined by subtasks)
                      </span>
                    )}
                  </p>
                  {loadingLawyers ? (
                    <div className="flex items-center justify-center p-2">
                      <LoadingSpinner className="h-5 w-5" />
                    </div>
                  ) : (
                    <Select
                      value={selectedLawyerId || undefined}
                      onValueChange={setSelectedLawyerId}
                      disabled={hasSubtasks} // Disable when there are subtasks
                    >
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            hasSubtasks
                              ? "Assigned based on first subtask"
                              : "Select team member"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {lawyersData?.groupedLawyers?.length > 0 ? (
                          lawyersData?.groupedLawyers?.map(
                            (lawFirmGroup: any) => (
                              <SelectGroup key={lawFirmGroup.lawFirmId}>
                                <SelectLabel>
                                  {lawFirmGroup.lawFirmName}
                                </SelectLabel>
                                {lawFirmGroup.lawyers.map((lawyer: any) => (
                                  <SelectItem
                                    key={lawyer.lawyerId}
                                    value={lawyer.userId}
                                  >
                                    {lawyer.user.name} - {lawyer.barNumber}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            )
                          )
                        ) : (
                          <SelectItem value="no-lawyers" disabled>
                            No lawyers available
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                  {hasSubtasks && (
                    <p className="text-xs text-muted-foreground mt-1">
                      The parent task will be assigned to the first
                      subtask&apos;s assignee automatically.
                    </p>
                  )}
                </div>

                {/* Due Date */}
                <div>
                  <p className="text-sm font-medium mb-2">Due Date</p>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? formatDate(date) : "Select date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Notes */}
                <div>
                  <p className="text-sm font-medium mb-2">Notes</p>
                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Add a note..."
                      value={noteValue}
                      onChange={(e) => setNoteValue(e.target.value)}
                      className="flex-1"
                    />
                  </div>
                </div>

                {/* Subtasks */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-sm font-medium">Subtasks</p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={addSubtask}
                    >
                      <Plus className="h-4 w-4 mr-1" /> Add Subtask
                    </Button>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-md p-3 mb-3">
                    <p className="text-sm text-blue-700">
                      <InfoIcon className="h-4 w-4 inline-block mr-1" />
                      Subtasks are completed sequentially. The first subtask
                      will start as &quot;In Progress&quot; and when completed,
                      the next subtask will automatically become active. Parent
                      task completion and assignment follow the active subtask.
                    </p>
                  </div>

                  {subtasks.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-2">
                      No subtasks. Add subtasks to break down this task into
                      sequential steps.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {subtasks.map((subtask, index) => (
                        <div
                          key={index}
                          className="border rounded-lg p-3 space-y-2"
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium">
                              Subtask {index + 1}
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => removeSubtask(index)}
                            >
                              Remove
                            </Button>
                          </div>

                          {/* Subtask Title */}
                          <Input
                            placeholder="Subtask title"
                            value={subtask.taskName}
                            onChange={(e) =>
                              updateSubtask(index, "taskName", e.target.value)
                            }
                          />

                          {/* Subtask Description */}
                          <Textarea
                            placeholder="Subtask description"
                            rows={2}
                            value={subtask.taskDesc}
                            onChange={(e) =>
                              updateSubtask(index, "taskDesc", e.target.value)
                            }
                          />

                          {/* Status and Priority row */}
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">
                                Status
                              </p>
                              <div className="px-3 py-2 border rounded-md text-sm flex items-center">
                                {index === 0 ? (
                                  <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs">
                                    Will start first
                                  </span>
                                ) : (
                                  <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded-full text-xs">
                                    Pending until previous tasks complete
                                  </span>
                                )}
                              </div>
                              <input
                                type="hidden"
                                value={index === 0 ? "in-progress" : "pending"}
                                onChange={() => {
                                  // Update hidden state field
                                  updateSubtask(
                                    index,
                                    "taskStatus",
                                    index === 0 ? "in-progress" : "pending"
                                  );
                                }}
                              />
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">
                                Priority
                              </p>
                              <Select
                                value={subtask.taskPriority}
                                onValueChange={(value) =>
                                  updateSubtask(index, "taskPriority", value)
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Priority" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="high">High</SelectItem>
                                  <SelectItem value="medium">Medium</SelectItem>
                                  <SelectItem value="low">Low</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>

                          {/* Assignee selection */}
                          <div>
                            <Select
                              value={subtask.taskAssignee || undefined}
                              onValueChange={(value) =>
                                updateSubtask(index, "taskAssignee", value)
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select assignee" />
                              </SelectTrigger>
                              <SelectContent>
                                {lawyersData?.groupedLawyers?.length > 0 ? (
                                  lawyersData?.groupedLawyers?.map(
                                    (lawFirmGroup: any) => (
                                      <SelectGroup key={lawFirmGroup.lawFirmId}>
                                        <SelectLabel>
                                          {lawFirmGroup.lawFirmName}
                                        </SelectLabel>
                                        {lawFirmGroup.lawyers.map(
                                          (lawyer: any) => (
                                            <SelectItem
                                              key={lawyer.lawyerId}
                                              value={lawyer.userId}
                                            >
                                              {lawyer.user.name} -{" "}
                                              {lawyer.barNumber}
                                            </SelectItem>
                                          )
                                        )}
                                      </SelectGroup>
                                    )
                                  )
                                ) : (
                                  <SelectItem value="no-lawyers" disabled>
                                    No lawyers available
                                  </SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                          </div>

                          {/* Subtask Due Date */}
                          <div className="mt-2">
                            <p className="text-xs text-muted-foreground mb-1">
                              Due Date
                            </p>
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button
                                  variant="outline"
                                  className="w-full justify-start text-left font-normal"
                                >
                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                  {subtask.taskDueDate
                                    ? formatDate(subtask.taskDueDate)
                                    : "Select date"}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0">
                                <Calendar
                                  mode="single"
                                  selected={subtask.taskDueDate}
                                  onSelect={(date) =>
                                    updateSubtask(index, "taskDueDate", date)
                                  }
                                  initialFocus
                                />
                              </PopoverContent>
                            </Popover>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <DialogFooter className="sm:justify-end">
                <Button
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateTask}
                  disabled={!taskTitle || createTask.isPending}
                >
                  {createTask.isPending ? "Saving..." : "Save Task"}
                </Button>
              </DialogFooter>
            </ScrollArea>
          </DialogContent>
        </Dialog>

        {/* Task Edit Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-md md:max-w-lg">
            <div className="h-[800px] sm:max-w-md md:max-w-lg overflow-y-auto pr-4">
              <DialogHeader>
                <DialogTitle>Edit Task Details</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {/* Title */}
                <div>
                  <p className="text-sm font-medium mb-2">Title</p>
                  <Input
                    placeholder="Enter task title"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                  />
                </div>

                {/* Description */}
                <div>
                  <p className="text-sm font-medium mb-2">Description</p>
                  <Textarea
                    placeholder="Enter task description"
                    rows={3}
                    value={taskDescription}
                    onChange={(e) => setTaskDescription(e.target.value)}
                  />
                </div>

                {/* Status and Priority */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium mb-2">Status</p>
                    <Select value={taskStatus} onValueChange={setTaskStatus}>
                      <SelectTrigger>
                        <SelectValue placeholder="Open" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="in-progress">In Progress</SelectItem>
                        <SelectItem value="on-hold">On Hold</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2">Priority</p>
                    <Select
                      value={taskPriority}
                      onValueChange={setTaskPriority}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="High" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Linked Case */}
                <div>
                  <p className="text-sm font-medium mb-2">Linked Case</p>
                  {loadingCases ? (
                    <div className="flex items-center justify-center p-2">
                      <LoadingSpinner className="h-5 w-5" />
                    </div>
                  ) : (
                    <Select
                      value={selectedCaseId?.toString() || undefined}
                      onValueChange={(value) =>
                        setSelectedCaseId(parseInt(value))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a case" />
                      </SelectTrigger>
                      <SelectContent>
                        {casesData?.groupedCases?.length > 0 ? (
                          casesData?.groupedCases?.map((lawFirmGroup: any) => (
                            <SelectGroup key={lawFirmGroup.lawFirmId}>
                              <SelectLabel>
                                {lawFirmGroup.lawFirmName}
                              </SelectLabel>
                              {lawFirmGroup.cases.map((caseItem: any) => (
                                <SelectItem
                                  key={caseItem.caseId}
                                  value={caseItem.caseId.toString()}
                                >
                                  {caseItem.caseTitle}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          ))
                        ) : (
                          <SelectItem value="no-cases" disabled>
                            No cases available
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                {/* Case Stage */}
                <div>
                  <p className="text-sm font-medium mb-2">Case Stage</p>
                  {loadingTimeline || !selectedCaseId ? (
                    <Select disabled>
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            selectedCaseId
                              ? "Loading stages..."
                              : "Select a case first"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="loading-stages">
                          Loading...
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <Select
                      value={selectedTimelineItemId?.toString() || undefined}
                      onValueChange={(value) =>
                        setSelectedTimelineItemId(parseInt(value))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select stage" />
                      </SelectTrigger>
                      <SelectContent>
                        {timelineData?.timelineItems?.length > 0 ? (
                          timelineData?.timelineItems?.map((item: any) => (
                            <SelectItem
                              key={item.timelineItemId}
                              value={item.timelineItemId.toString()}
                            >
                              {item.stageName}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="no-stages" disabled>
                            No stages available for this case
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                {/* Assigned To */}
                <div>
                  <p className="text-sm font-medium mb-2">
                    Assigned To
                    {hasSubtasks && (
                      <span className="text-xs text-muted-foreground ml-2">
                        (Determined by subtasks)
                      </span>
                    )}
                  </p>
                  {loadingLawyers ? (
                    <div className="flex items-center justify-center p-2">
                      <LoadingSpinner className="h-5 w-5" />
                    </div>
                  ) : (
                    <Select
                      value={selectedLawyerId || undefined}
                      onValueChange={setSelectedLawyerId}
                      disabled={hasSubtasks} // Disable when there are subtasks
                    >
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            hasSubtasks
                              ? "Assigned based on first subtask"
                              : "Select team member"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {lawyersData?.groupedLawyers?.length > 0 ? (
                          lawyersData?.groupedLawyers?.map(
                            (lawFirmGroup: any) => (
                              <SelectGroup key={lawFirmGroup.lawFirmId}>
                                <SelectLabel>
                                  {lawFirmGroup.lawFirmName}
                                </SelectLabel>
                                {lawFirmGroup.lawyers.map((lawyer: any) => (
                                  <SelectItem
                                    key={lawyer.lawyerId}
                                    value={lawyer.userId}
                                  >
                                    {lawyer.user.name} - {lawyer.barNumber}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            )
                          )
                        ) : (
                          <SelectItem value="no-lawyers" disabled>
                            No lawyers available
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                  {hasSubtasks && (
                    <p className="text-xs text-muted-foreground mt-1">
                      The parent task will be assigned to the first
                      subtask&apos;s assignee automatically.
                    </p>
                  )}
                </div>

                {/* Due Date */}
                <div>
                  <p className="text-sm font-medium mb-2">Due Date</p>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? formatDate(date) : "Select date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Notes */}
                <div>
                  <p className="text-sm font-medium mb-2">Notes</p>
                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Add a note..."
                      value={noteValue}
                      onChange={(e) => setNoteValue(e.target.value)}
                      className="flex-1"
                    />
                  </div>
                </div>
              </div>
              <DialogFooter className="sm:justify-end">
                <Button
                  variant="outline"
                  onClick={() => setIsEditDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleUpdateTask}
                  disabled={!taskTitle || updateTask.isPending}
                >
                  {updateTask.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>

        {/* Task Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
          {/* High Priority Card */}
          <Card className={cn("shadow-sm border-l-4 border-l-red-500")}>
            <CardContent className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium">High Priority</p>
                  <h3 className="text-2xl font-bold mt-1">0</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Require immediate attention
                  </p>
                </div>
                <AlertCircle className="h-5 w-5 text-red-500" />
              </div>
            </CardContent>
          </Card>

          {/* Due This Week Card */}
          <Card className={cn("shadow-sm border-l-4 border-l-amber-500")}>
            <CardContent className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium">Due This Week</p>
                  <h3 className="text-2xl font-bold mt-1">0</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Tasks due in 7 days
                  </p>
                </div>
                <CalendarDays className="h-5 w-5 text-amber-500" />
              </div>
            </CardContent>
          </Card>

          {/* Avg. Completion Time Card */}
          <Card className={cn("shadow-sm border-l-4 border-l-green-500")}>
            <CardContent className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium">Avg. Completion Time</p>
                  <h3 className="text-2xl font-bold mt-1">0 days</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    For completed tasks
                  </p>
                </div>
                <Clock className="h-5 w-5 text-green-500" />
              </div>
            </CardContent>
          </Card>

          {/* Unassigned Card */}
          <Card className={cn("shadow-sm border-l-4 border-l-blue-500")}>
            <CardContent className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium">Unassigned</p>
                  <h3 className="text-2xl font-bold mt-1">0</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Need assignment
                  </p>
                </div>
                <UserX className="h-5 w-5 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          {/* On Hold Card */}
          <Card className={cn("shadow-sm border-l-4 border-l-slate-500")}>
            <CardContent className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium">On Hold</p>
                  <h3 className="text-2xl font-bold mt-1">0</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Tasks currently paused
                  </p>
                </div>
                <PauseCircle className="h-5 w-5 text-slate-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tasks Table */}
        <div className={cn("rounded-lg border")}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead
                  onClick={() => toggleSort("status")}
                  className="cursor-pointer"
                >
                  <div className="flex items-center">
                    Status
                    {sorting.column === "status" && (
                      <ArrowUpDown
                        className={cn(
                          "ml-1 h-4 w-4",
                          sorting.direction === "desc" && "transform rotate-180"
                        )}
                      />
                    )}
                  </div>
                </TableHead>
                <TableHead
                  onClick={() => toggleSort("title")}
                  className="cursor-pointer"
                >
                  <div className="flex items-center">
                    Title
                    {sorting.column === "title" && (
                      <ArrowUpDown
                        className={cn(
                          "ml-1 h-4 w-4",
                          sorting.direction === "desc" && "transform rotate-180"
                        )}
                      />
                    )}
                  </div>
                </TableHead>
                <TableHead
                  onClick={() => toggleSort("dueDate")}
                  className="cursor-pointer"
                >
                  <div className="flex items-center">
                    Due Date
                    {sorting.column === "dueDate" && (
                      <ArrowUpDown
                        className={cn(
                          "ml-1 h-4 w-4",
                          sorting.direction === "desc" && "transform rotate-180"
                        )}
                      />
                    )}
                  </div>
                </TableHead>
                <TableHead
                  onClick={() => toggleSort("assignee")}
                  className="cursor-pointer"
                >
                  <div className="flex items-center">
                    Assigned To
                    {sorting.column === "assignee" && (
                      <ArrowUpDown
                        className={cn(
                          "ml-1 h-4 w-4",
                          sorting.direction === "desc" && "transform rotate-180"
                        )}
                      />
                    )}
                  </div>
                </TableHead>
                <TableHead
                  onClick={() => toggleSort("organization")}
                  className="cursor-pointer"
                >
                  <div className="flex items-center">
                    Organization
                    {sorting.column === "organization" && (
                      <ArrowUpDown
                        className={cn(
                          "ml-1 h-4 w-4",
                          sorting.direction === "desc" && "transform rotate-180"
                        )}
                      />
                    )}
                  </div>
                </TableHead>
                <TableHead
                  onClick={() => toggleSort("case")}
                  className="cursor-pointer"
                >
                  <div className="flex items-center">
                    Linked Case
                    {sorting.column === "case" && (
                      <ArrowUpDown
                        className={cn(
                          "ml-1 h-4 w-4",
                          sorting.direction === "desc" && "transform rotate-180"
                        )}
                      />
                    )}
                  </div>
                </TableHead>
                <TableHead>Parent Task</TableHead>
                <TableHead
                  onClick={() => toggleSort("priority")}
                  className="cursor-pointer"
                >
                  <div className="flex items-center">
                    Priority
                    {sorting.column === "priority" && (
                      <ArrowUpDown
                        className={cn(
                          "ml-1 h-4 w-4",
                          sorting.direction === "desc" && "transform rotate-180"
                        )}
                      />
                    )}
                  </div>
                </TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loadingTasks ? (
                <TableRow>
                  <td colSpan={9} className={cn("text-center py-4")}>
                    <LoadingSpinner className={cn("mx-auto h-6 w-6")} />
                  </td>
                </TableRow>
              ) : filteredAndSortedTasks.length === 0 ? (
                <TableRow>
                  <td
                    colSpan={9}
                    className={cn("text-center py-4 text-muted-foreground")}
                  >
                    No tasks found
                  </td>
                </TableRow>
              ) : (
                filteredAndSortedTasks.map((task: any) => (
                  <TableRow
                    key={task.taskId}
                    className={cn("cursor-pointer")}
                    onClick={() =>
                      router.push(`/dashboard/tasks/${task.taskId}`)
                    }
                  >
                    <TableCell>
                      <span
                        className={cn(
                          "px-2 py-1 rounded-full text-xs font-medium",
                          getStatusBadge(task.taskStatus || "open")
                        )}
                      >
                        {task.taskStatus || "Open"}
                      </span>
                    </TableCell>
                    <TableCell className={cn("font-medium")}>
                      {task.subtasks && task.subtasks.length > 0 && (
                        <div className="flex items-center">
                          <span className="text-xs bg-gray-100 px-2 py-1 rounded-full mr-2">
                            {
                              task.subtasks.filter(
                                (st: any) => st.taskStatus === "completed"
                              ).length
                            }
                            /{task.subtasks.length}
                          </span>
                          {/* Show current active subtask indicator */}
                          {task.subtasks.some(
                            (st: any) => st.taskStatus === "in-progress"
                          ) && (
                            <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full mr-2">
                              In Progress
                            </span>
                          )}
                        </div>
                      )}
                      {task.taskName}
                    </TableCell>
                    <TableCell>{formatDueDate(task.taskDueDate)}</TableCell>
                    <TableCell>
                      {task.assignee?.user ? (
                        <div className={cn("flex items-center gap-2")}>
                          {task.assignee.user.image ? (
                            <Image
                              src={task.assignee.user.image}
                              alt={task.assignee.user.name || "User"}
                              className={cn("w-6 h-6 rounded-full")}
                              width={24}
                              height={24}
                            />
                          ) : (
                            <div
                              className={cn(
                                "w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs text-primary font-medium"
                              )}
                            >
                              {(task.assignee.user.name || "U")[0]}
                            </div>
                          )}
                          <span>{task.assignee.user.name}</span>
                        </div>
                      ) : (
                        <span className={cn("text-muted-foreground")}>
                          Unassigned
                        </span>
                      )}
                    </TableCell>
                    <TableCell>{task.assignee?.lawFirm?.name || "—"}</TableCell>
                    <TableCell>
                      {task.case ? (
                        <a
                          href={`/dashboard/cases/${task.case.caseId}`}
                          className={cn("text-primary hover:underline")}
                        >
                          {task.case.caseTitle}
                        </a>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      {task.parentTaskId ? (
                        <Link
                          href={`/dashboard/tasks/${task.parentTaskId}`}
                          className={cn("text-primary hover:underline")}
                          onClick={(e) => {
                            e.stopPropagation();
                          }}
                        >
                          {task.parentTask?.taskName ||
                            `Task #${task.parentTaskId}`}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "px-2 py-1 rounded-full text-xs font-medium",
                          getPriorityBadge(task.taskPriority || "medium")
                        )}
                      >
                        {task.taskPriority || "Medium"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation(); // Prevent row click when edit button is clicked
                          openEditModal(task);
                        }}
                      >
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </main>
    </div>
  );
}
