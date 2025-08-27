import { useMutation, useQueryClient } from "@tanstack/react-query";

// Fetch all cases grouped by law firm
export const getAllCasesQuery = () => ({
  queryKey: ["allCases"],
  queryFn: async () => {
    const response = await fetch("/api/cases/all", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch cases");
    }

    const data = await response.json();

    console.log("data", data);
    return {
      cases: data.cases || [],
      groupedCases: data.groupedCases || [],
    };
  },
});

// Fetch timeline items for a specific case
export const getCaseTimelineItemsQuery = (caseId: number | null) => ({
  queryKey: ["caseTimelineItems", caseId],
  queryFn: async () => {
    if (!caseId) return { timelineItems: [] };

    const response = await fetch(`/api/cases/${caseId}/timeline`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch timeline items");
    }

    const data = await response.json();
    return {
      timelineItems: data.timelineItems || [],
    };
  },
  enabled: !!caseId, // Only run the query if caseId is provided
});

// Create a new task
export const useCreateTaskMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (taskData: {
      taskName: string;
      taskDesc?: string;
      taskDueDate?: string;
      taskPriority?: string;
      caseId?: number;
      timelineItemId?: number;
      taskAssignee?: string;
      taskStatus?: string;
      notes?: string;
      subtasks?: Array<{
        taskName: string;
        taskDesc?: string;
        taskDueDate?: string;
        taskPriority?: string;
        taskAssignee?: string;
        taskStatus?: string;
        taskOrder: number;
      }>;
    }) => {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(taskData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create task");
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate relevant queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
};

// Fetch all tasks
export const getTasksQuery = () => ({
  queryKey: ["tasks"],
  queryFn: async () => {
    const response = await fetch("/api/tasks", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch tasks");
    }

    const data = await response.json();
    return data.tasks || [];
  },
});

// Task update mutation
export const useUpdateTaskMutation = (taskId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error("Failed to update task");
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate tasks queries to trigger refetch
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["task", taskId] });
    },
  });
};

// Get task by ID
export const getTaskByIdQuery = (taskId: number) => ({
  queryKey: ["task", taskId],
  queryFn: async () => {
    if (isNaN(taskId)) {
      throw new Error("Invalid task ID");
    }

    const response = await fetch(`/api/tasks/${taskId}`);

    if (!response.ok) {
      throw new Error("Failed to fetch task");
    }

    const data = await response.json();
    return data.task;
  },
  enabled: !isNaN(taskId),
});
