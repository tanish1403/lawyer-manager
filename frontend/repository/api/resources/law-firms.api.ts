import { resourceAPI } from "../common";

// Request type for inviting a law firm
export interface InviteLawFirmRequest {
  lawFirmEmail: string; // Email of the law firm to invite (required)
  role: string; // Role in the organization
  lawFirmName?: string; // Optional if inviting existing law firm
  lawFirmAddress?: string; // Optional if inviting existing law firm
  lawFirmPhone?: string; // Optional if inviting existing law firm
  organizationId: string; // Organization sending the invitation
}

// Response type for invitation
export interface InvitationResponse {
  id: string;
  email: string; // This matches the lawFirmEmail on the server
  role: string;
  status: "pending" | "accepted" | "rejected" | "canceled";
  expiresAt: Date;
  organizationId: string;
  lawFirmName?: string;
  lawFirmAddress?: string;
  lawFirmPhone?: string;
  lawFirmEmail?: string;
}

// API function type
export type InviteLawFirmAPIFn = (
  data: InviteLawFirmRequest
) => Promise<InvitationResponse>;

// API implementation
export const inviteLawFirmAPI: InviteLawFirmAPIFn = async (data) => {
  const response = await resourceAPI.post<{ invitation: InvitationResponse }>(
    `/organizations/${data.organizationId}/inviteLawFirm`,
    {
      // The server expects lawFirmEmail to be used as the email for the invitation
      role: data.role,
      lawFirmName: data.lawFirmName,
      lawFirmAddress: data.lawFirmAddress,
      lawFirmPhone: data.lawFirmPhone,
      lawFirmEmail: data.lawFirmEmail,
    }
  );
  return response.data.invitation;
};
