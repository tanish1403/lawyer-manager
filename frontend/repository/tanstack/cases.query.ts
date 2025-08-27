import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  listCasesAPI,
  createCaseAPI,
  createCaseContactAPI,
  CreateCaseContactAPIFn,
} from "../api/resources/cases.api";
import { queryClient } from "../common";

export const getCasesQuery = () => {
  return queryOptions({
    queryKey: ["cases"],
    queryFn: () => listCasesAPI(),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useCreateCaseMutation = () => {
  return useMutation({
    mutationFn: createCaseAPI,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["cases"],
      });
    },
  });
};

export const getCaseByIdQuery = (caseId: number) => ({
  queryKey: ["case", caseId],
  queryFn: async () => {
    const response = await fetch(`/api/cases/${caseId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch case details");
    }

    const data = await response.json();
    return data.case;
  },
});

export const useCreateCaseContactMutation = (caseId: number) => {
  return useMutation({
    mutationFn: (data: Parameters<CreateCaseContactAPIFn>[1]) =>
      createCaseContactAPI(caseId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["cases", caseId],
      });
    },
  });
};

// Fetch all lawyers in the organization or from the same law firm
export const getOrganizationLawyersQuery = () => ({
  queryKey: ["organizationLawyers"],
  queryFn: async () => {
    const response = await fetch("/api/organizations/lawyers", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch lawyers");
    }

    const data = await response.json();
    return {
      lawyers: data.lawyers,
      groupedLawyers: data.groupedLawyers || [], // Support the new grouped format
    };
  },
});

// Assign lawyer to a case
export const useAssignLawyerToCaseMutation = (caseId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (lawyerId: number) => {
      const response = await fetch(`/api/cases/${caseId}/assign-lawyer`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ lawyerId }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to assign lawyer to case");
      }

      return response.json();
    },
    onSuccess: () => {
      // Explicitly invalidate and refetch the case data
      queryClient.invalidateQueries({ queryKey: ["case", caseId] });
      // Also invalidate the cases list if you're showing it elsewhere
      queryClient.invalidateQueries({ queryKey: ["cases"] });
    },
  });
};

// Assign law firm to a case
export const useAssignLawFirmToCaseMutation = (caseId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (lawFirmId: number) => {
      const response = await fetch(`/api/cases/${caseId}/assign-lawfirm`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ lawFirmId }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || "Failed to assign law firm to case"
        );
      }

      return response.json();
    },
    onSuccess: () => {
      // Explicitly invalidate and refetch the case data
      queryClient.invalidateQueries({ queryKey: ["case", caseId] });
      // Also invalidate the cases list if you're showing it elsewhere
      queryClient.invalidateQueries({ queryKey: ["cases"] });
    },
  });
};

// Remove law firm from a case
export const useRemoveLawFirmFromCaseMutation = (caseId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (lawFirmId: number) => {
      const response = await fetch(
        `/api/cases/${caseId}/assign-lawfirm?lawFirmId=${lawFirmId}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || "Failed to remove law firm from case"
        );
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["case", caseId] });
      queryClient.invalidateQueries({ queryKey: ["cases"] });
    },
  });
};
