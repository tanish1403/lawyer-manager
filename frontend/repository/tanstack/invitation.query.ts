import { useMutation, useQuery } from "@tanstack/react-query";
import {
  acceptInvitationAPI,
  getInvitationAPI,
} from "../api/resources/invitation.api";
import { queryClient } from "../common";

// Query keys for invitations
const invitationKeys = {
  all: ["invitations"] as const,
  detail: (id: string) => [...invitationKeys.all, id] as const,
};

// Query to get invitation details
export const useGetInvitation = (invitationId: string) => {
  return useQuery({
    queryKey: invitationKeys.detail(invitationId),
    queryFn: () => getInvitationAPI(invitationId),
    enabled: !!invitationId,
  });
};

// Mutation to accept an invitation
export const useAcceptInvitationMutation = () => {
  return useMutation({
    mutationFn: acceptInvitationAPI,
    onSuccess: () => {
      // Invalidate organizations query to refresh the data
      queryClient.invalidateQueries({
        queryKey: ["organizations"],
      });

      // Invalidate all invitation queries
      queryClient.invalidateQueries({
        queryKey: invitationKeys.all,
      });
    },
  });
};
