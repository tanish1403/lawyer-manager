import { resourceAPI } from "../common";

type User = {
  id: string;
  name: string;
  email: string;
  image: string | null;
};

type Lawyer = {
  lawyerId: number;
  barNumber: string;
  licenseState: string;
  yearsOfExperience: number;
  lawFirmId: number;
  userId: string;
  createdAt: string; // ISO 8601 date string
  updatedAt: string; // ISO 8601 date string
  user: User;
};

type LawFirm = {
  lawFirmId: number;
  name: string;
  address: string;
  phoneNumber: string;
  createdAt: string; // ISO 8601 date string
  updatedAt: string; // ISO 8601 date string
  organizationId: string;
  lawyers: Lawyer[];
};

type Organization = {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  createdAt: string; // ISO 8601 date string
  metadata: any | null; // Adjust type as necessary based on actual metadata structure
  lawFirms: LawFirm[];
};

export type CreateOrganizationAPIFn = (
  data: CreateOrganizationRequest
) => Promise<Organization>;

interface CreateOrganizationRequest {
  name: string;
  slug: string;
}

interface CreateOrganizationResponse {
  organization: Organization;
}

export const createOrganizationAPI: CreateOrganizationAPIFn = async (
  data: CreateOrganizationRequest
) => {
  const response = await resourceAPI.post<CreateOrganizationResponse>(
    "/organizations",
    data
  );
  return response.data.organization;
};

export type GetOrganizationAPIFn = () => Promise<OrganizationDetails>;
export type DeleteOrganizationAPIFn = (organizationId: string) => Promise<void>;

export interface OrganizationDetails {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
  createdAt: string;
  metadata: any;
  lawFirms: LawFirm[];
}

export const getOrganizationAPI: GetOrganizationAPIFn = async () => {
  const response = await resourceAPI.get<{ data: OrganizationDetails }>(
    "/organizations"
  );
  return response.data.data;
};

export const deleteOrganizationAPI: DeleteOrganizationAPIFn = async (
  organizationId: string
) => {
  await resourceAPI.delete(`/organizations/${organizationId}`);
};
