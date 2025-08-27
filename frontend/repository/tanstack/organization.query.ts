import { useMutation, useQuery } from "@tanstack/react-query";
import {
  createOrganizationAPI,
  getOrganizationAPI,
  deleteOrganizationAPI,
} from "../api/resources/organization.api";
import { queryClient } from "../common";

export const useCreateOrganizationMutation = () => {
  return useMutation({
    mutationFn: createOrganizationAPI,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["organizations"],
      });
    },
  });
};

export const useGetOrganization = () => {
  return useQuery({
    queryKey: ["organizations"],
    queryFn: () => getOrganizationAPI(),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useDeleteOrganizationMutation = () => {
  return useMutation({
    mutationFn: deleteOrganizationAPI,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["organizations"],
      });
    },
  });
};
