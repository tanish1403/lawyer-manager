import { useMutation } from "@tanstack/react-query";
import {
  inviteLawFirmAPI,
  InviteLawFirmRequest,
} from "../api/resources/law-firms.api";
import { queryClient } from "../common";

// Law firm keys for cache management
const lawFirmKeys = {
  all: ["law-firms"] as const,
  organization: (organizationId: string) =>
    [...lawFirmKeys.all, "organization", organizationId] as const,
};

// Invite law firm mutation
export const useInviteLawFirmMutation = (organizationId: string) => {
  return useMutation({
    mutationFn: (data: Omit<InviteLawFirmRequest, "organizationId">) =>
      inviteLawFirmAPI({ ...data, organizationId }),
    onSuccess: () => {
      // Invalidate organization queries to refresh the data
      queryClient.invalidateQueries({
        queryKey: ["organizations", organizationId],
      });
    },
  });
};
