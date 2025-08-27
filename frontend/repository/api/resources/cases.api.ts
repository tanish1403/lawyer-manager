import { resourceAPI } from "../common";
import { Case } from "@/app/dashboard/cases/types";

interface ListCasesResponse {
  cases: Case[];
}

interface CreateCaseResponse {
  case: Case;
}

interface CreateCaseRequest {
  caseTitle: string;
  caseType: string;
  casePriority: string;
  clients: { name: string; email: string }[];
  timelineStages?: {
    stageName: string;
    stageDescription?: string;
    timelineItemNumber: number;
    timelineItemStatus: string;
  }[];
}

interface CreateContactRequest {
  name: string;
  email: string;
}

export type ListCasesAPIFn = () => Promise<Case[]>;
export type CreateCaseAPIFn = (data: CreateCaseRequest) => Promise<Case>;
export type GetCaseByIdAPIFn = (caseId: number) => Promise<Case>;
export type CreateCaseContactAPIFn = (
  caseId: number,
  data: CreateContactRequest
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
) => Promise<any>;

export const listCasesAPI: ListCasesAPIFn = async () => {
  const response = await resourceAPI.get<ListCasesResponse>("/cases");
  if (!response.data?.cases) return [];
  return response.data.cases;
};

export const createCaseAPI: CreateCaseAPIFn = async (
  data: CreateCaseRequest
) => {
  const response = await resourceAPI.post<CreateCaseResponse>("/cases", data);
  return response.data.case;
};

export const getCaseByIdAPI: GetCaseByIdAPIFn = async (caseId: number) => {
  const response = await resourceAPI.get<{ case: Case }>(`/cases/${caseId}`);
  return response.data.case;
};

export const createCaseContactAPI: CreateCaseContactAPIFn = async (
  caseId: number,
  data: CreateContactRequest
) => {
  const response = await resourceAPI.post(`/cases/${caseId}/contacts`, data);
  return response.data.contact;
};
