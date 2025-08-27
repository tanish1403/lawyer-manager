import { resourceAPI } from "../common";

// Accept invitation function type
export type AcceptInvitationAPIFn = (
  invitationId: string
) => Promise<{ success: boolean; message: string }>;

// API implementation
export const acceptInvitationAPI: AcceptInvitationAPIFn = async (
  invitationId
) => {
  const response = await resourceAPI.post<{
    success: boolean;
    message: string;
  }>(`/invitations/${invitationId}/accept`);
  return response.data;
};

// Get invitation details
export type GetInvitationAPIFn = (
  invitationId: string
) => Promise<InvitationDetails>;

export interface InvitationDetails {
  id: string;
  email: string;
  role: string;
  status: "pending" | "accepted" | "rejected" | "canceled";
  expiresAt: string;
  organizationId: string;
  organization: {
    id: string;
    name: string;
    logo: string | null;
  };
  lawFirmName: string | null;
  lawFirmAddress: string | null;
  lawFirmPhone: string | null;
}

export const getInvitationAPI: GetInvitationAPIFn = async (invitationId) => {
  const response = await resourceAPI.get<{ data: InvitationDetails }>(
    `/invitations/${invitationId}`
  );
  return response.data.data;
};
